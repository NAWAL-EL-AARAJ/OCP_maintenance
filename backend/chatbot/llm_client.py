"""Orchestrateur de l'agent : boucle LLM <-> outils, en streaming, avec Gemini
(google-genai). Function calling MANUEL (automatic_function_calling désactivé) :
c'est cette couche qui décide d'exécuter les outils, pas le SDK — nécessaire
pour appliquer le RBAC et journaliser chaque appel avant de renvoyer le résultat
au modèle.

Événements émis (dicts JSON-sérialisables, un par ligne SSE côté route) :
  {"type": "text_delta", "text": "..."}
  {"type": "tool_call", "name": "...", "args": {...}}
  {"type": "tool_result", "name": "...", "success": bool, "result": {...}|null, "error": "..."|null}
  {"type": "error", "code": "quota"|"blocked"|"generic"|"timeout"|"loop_limit", "message": "..."}
  {"type": "done", "text": "réponse finale complète"}
"""
import time
from typing import AsyncGenerator, Awaitable, Callable

from google import genai
from google.genai import types, errors

from config import settings
from chatbot.tools.base import tools_for_role
from chatbot.tools.schema_utils import pydantic_to_gemini_schema
from chatbot.prompt_loader import get_system_prompt

# ToolExecutor : (tool_name, args_dict) -> (result_dict, success, error_message)
ToolExecutor = Callable[[str, dict], Awaitable[tuple[dict, bool, str | None]]]

_client: genai.Client | None = None


def _get_client() -> genai.Client:
    global _client
    if _client is None:
        _client = genai.Client(api_key=settings.gemini_api_key)
    return _client


def _build_gemini_tools(role: str) -> list[types.Tool] | None:
    tools = tools_for_role(role)
    if not tools:
        return None
    declarations = [
        types.FunctionDeclaration(
            name=t.name,
            description=t.description,
            parameters_json_schema=pydantic_to_gemini_schema(t.params_model),
        )
        for t in tools
    ]
    return [types.Tool(function_declarations=declarations)]


def build_history_contents(messages: list[dict]) -> list[types.Content]:
    """messages: [{"role": "user"|"assistant", "content": "..."}]  (historique déjà
    persisté — voir chat_service pour pourquoi on ne rejoue pas les tool_calls bruts)."""
    role_map = {"user": "user", "assistant": "model"}
    return [
        types.Content(role=role_map.get(m["role"], "user"), parts=[types.Part(text=m["content"] or "")])
        for m in messages
        if m.get("content")
    ]


async def run_agent_loop(
    history: list[types.Content],
    user_message: str,
    role: str,
    execute_tool: ToolExecutor,
) -> AsyncGenerator[dict, None]:
    contents = list(history) + [types.Content(role="user", parts=[types.Part(text=user_message)])]

    cfg = types.GenerateContentConfig(
        system_instruction=get_system_prompt(),
        tools=_build_gemini_tools(role),
        automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
        http_options=types.HttpOptions(timeout=45_000),
    )

    client = _get_client()
    deadline = time.monotonic() + settings.chat_request_timeout_s
    full_text_parts: list[str] = []

    try:
        for iteration in range(settings.chat_max_tool_iterations + 1):
            if time.monotonic() > deadline:
                yield {"type": "error", "code": "timeout", "message": "La réponse a pris trop de temps, réessaie."}
                return

            stream = await client.aio.models.generate_content_stream(
                model=settings.chatbot_model, contents=contents, config=cfg,
            )

            turn_parts: list[types.Part] = []
            function_calls: list[types.FunctionCall] = []

            async for chunk in stream:
                for candidate in (chunk.candidates or []):
                    if not candidate.content or not candidate.content.parts:
                        continue
                    for part in candidate.content.parts:
                        turn_parts.append(part)
                        if part.function_call:
                            function_calls.append(part.function_call)
                        elif part.text:
                            full_text_parts.append(part.text)
                            yield {"type": "text_delta", "text": part.text}

            if not function_calls:
                yield {"type": "done", "text": "".join(full_text_parts)}
                return

            if iteration >= settings.chat_max_tool_iterations:
                yield {
                    "type": "error", "code": "loop_limit",
                    "message": "Trop d'étapes nécessaires pour répondre à cette question, réponse interrompue.",
                }
                return

            # Le tour du modèle (texte éventuel + appels d'outils) rejoint l'historique tel quel,
            # thought_signature inclus s'il y en a — nécessaire pour la cohérence multi-tours.
            contents.append(types.Content(role="model", parts=turn_parts))

            response_parts: list[types.Part] = []
            for call in function_calls:
                args = dict(call.args or {})
                yield {"type": "tool_call", "name": call.name, "args": args}

                result, success, error_message = await execute_tool(call.name, args)

                yield {
                    "type": "tool_result", "name": call.name, "success": success,
                    "result": result if success else None, "error": error_message,
                }
                response_parts.append(
                    types.Part.from_function_response(
                        name=call.name,
                        response=result if success else {"error": error_message or "Erreur inconnue"},
                    )
                )
            contents.append(types.Content(role="user", parts=response_parts))

    except errors.APIError as e:
        if e.code == 429:
            yield {"type": "error", "code": "quota", "message": "Quota Gemini atteint pour le moment — réessaie dans une minute."}
        elif e.code in (401, 403):
            yield {"type": "error", "code": "blocked", "message": "Accès au modèle Gemini refusé (clé API ou projet Google Cloud à vérifier)."}
        else:
            yield {"type": "error", "code": "generic", "message": f"Erreur de l'assistant ({e.code}) : {e.message}"}
    except Exception as e:  # filet de sécurité : jamais laisser planter le stream SSE brut
        yield {"type": "error", "code": "generic", "message": f"Erreur inattendue de l'assistant : {e}"}

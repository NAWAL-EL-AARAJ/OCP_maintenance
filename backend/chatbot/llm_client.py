"""Orchestrateur de l'agent : boucle LLM <-> outils, en streaming, avec Groq
(API compatible OpenAI, SDK officiel `groq`). Function calling MANUEL : c'est
cette couche qui décide d'exécuter les outils, pas le SDK — nécessaire pour
appliquer le RBAC et journaliser chaque appel avant de renvoyer le résultat au modèle.

Le protocole d'événements émis est identique quel que soit le fournisseur LLM
(c'était déjà le cas avec Gemini) : chat_service.py et le frontend n'ont rien
à connaître de Groq/OpenAI, ils consomment juste ces dicts.

Événements émis (dicts JSON-sérialisables, un par ligne SSE côté route) :
  {"type": "text_delta", "text": "..."}
  {"type": "tool_call", "name": "...", "args": {...}}
  {"type": "tool_result", "name": "...", "success": bool, "result": {...}|null, "error": "..."|null}
  {"type": "error", "code": "quota"|"blocked"|"generic"|"timeout"|"loop_limit", "message": "..."}
  {"type": "done", "text": "réponse finale complète"}
"""
import json
import time
from typing import AsyncGenerator, Awaitable, Callable

import groq

from config import settings
from chatbot.tools.base import tools_for_role
from chatbot.tools.schema_utils import pydantic_to_openai_schema
from chatbot.prompt_loader import get_system_prompt

# ToolExecutor : (tool_name, args_dict) -> (result_dict, success, error_message)
ToolExecutor = Callable[[str, dict], Awaitable[tuple[dict, bool, str | None]]]

_client: groq.AsyncGroq | None = None


def _get_client() -> groq.AsyncGroq:
    global _client
    if _client is None:
        _client = groq.AsyncGroq(api_key=settings.groq_api_key)
    return _client


def _build_tools(role: str) -> list[dict] | None:
    """Format OpenAI/Groq : [{"type": "function", "function": {name, description, parameters}}, ...]"""
    tools = tools_for_role(role)
    if not tools:
        return None
    return [
        {
            "type": "function",
            "function": {
                "name": t.name,
                "description": t.description,
                "parameters": pydantic_to_openai_schema(t.params_model),
            },
        }
        for t in tools
    ]


def build_history_contents(messages: list[dict]) -> list[dict]:
    """messages: [{"role": "user"|"assistant", "content": "..."}] (historique déjà
    persisté) -> messages au format OpenAI/Groq. Pas de mapping de rôle nécessaire
    ici (contrairement à Gemini où "assistant" devenait "model")."""
    return [{"role": m["role"], "content": m.get("content") or ""} for m in messages if m.get("content")]


def _error_event(exc: Exception) -> dict:
    if isinstance(exc, groq.RateLimitError):
        return {"type": "error", "code": "quota", "message": "Quota Groq atteint pour le moment — réessaie dans une minute."}
    if isinstance(exc, (groq.AuthenticationError, groq.PermissionDeniedError)):
        return {"type": "error", "code": "blocked", "message": "Accès au modèle Groq refusé (clé API à vérifier)."}
    if isinstance(exc, groq.APITimeoutError):
        return {"type": "error", "code": "timeout", "message": "Le modèle Groq a mis trop de temps à répondre, réessaie."}
    if isinstance(exc, groq.BadRequestError):
        return {"type": "error", "code": "generic", "message": f"Requête invalide envoyée au modèle : {exc.message}"}
    if isinstance(exc, groq.APIStatusError):
        return {"type": "error", "code": "generic", "message": f"Erreur du modèle Groq ({exc.status_code}) : {exc.message}"}
    if isinstance(exc, groq.APIConnectionError):
        return {"type": "error", "code": "generic", "message": "Impossible de contacter Groq — vérifie la connexion réseau."}
    if isinstance(exc, groq.APIError) and "tool call validation failed" in str(exc).lower():
        # Groq valide côté serveur les arguments générés par le modèle contre le schéma
        # de l'outil, en cours de streaming, et coupe le flux si le modèle a produit une
        # valeur hors schéma (ex: un état hors de l'enum Bon état/Surveillance/Critique).
        # C'est une erreur de génération du modèle, pas un bug de notre schéma ni un crash.
        return {
            "type": "error", "code": "model_tool_error",
            "message": "Le modèle a généré un appel d'outil invalide (valeur non reconnue) — réessaie ou reformule ta question.",
        }
    if isinstance(exc, groq.APIError):
        return {"type": "error", "code": "generic", "message": f"Erreur du modèle Groq : {exc}"}
    return {"type": "error", "code": "generic", "message": f"Erreur inattendue de l'assistant : {exc}"}


async def run_agent_loop(
    history: list[dict],
    user_message: str,
    role: str,
    execute_tool: ToolExecutor,
) -> AsyncGenerator[dict, None]:
    messages = [{"role": "system", "content": get_system_prompt()}] + list(history) + [{"role": "user", "content": user_message}]
    tools = _build_tools(role)

    client = _get_client()
    deadline = time.monotonic() + settings.chat_request_timeout_s
    full_text_parts: list[str] = []

    try:
        for iteration in range(settings.chat_max_tool_iterations + 1):
            if time.monotonic() > deadline:
                yield {"type": "error", "code": "timeout", "message": "La réponse a pris trop de temps, réessaie."}
                return

            stream = await client.chat.completions.create(
                model=settings.chatbot_model,
                messages=messages,
                tools=tools,
                tool_choice="auto" if tools else None,
                stream=True,
                timeout=45.0,
            )

            turn_text_parts: list[str] = []
            # Les tool calls arrivent potentiellement fragmentés sur plusieurs chunks
            # (norme OpenAI streaming) : on accumule par index jusqu'à la fin du tour.
            tool_calls_acc: dict[int, dict] = {}
            finish_reason = None

            async for chunk in stream:
                choice = chunk.choices[0] if chunk.choices else None
                if not choice:
                    continue
                if choice.finish_reason:
                    finish_reason = choice.finish_reason

                delta = choice.delta
                if delta and delta.content:
                    turn_text_parts.append(delta.content)
                    full_text_parts.append(delta.content)
                    yield {"type": "text_delta", "text": delta.content}

                if delta and delta.tool_calls:
                    for tc_delta in delta.tool_calls:
                        acc = tool_calls_acc.setdefault(tc_delta.index, {"id": None, "name": None, "arguments": ""})
                        if tc_delta.id:
                            acc["id"] = tc_delta.id
                        if tc_delta.function:
                            if tc_delta.function.name:
                                acc["name"] = tc_delta.function.name
                            if tc_delta.function.arguments:
                                acc["arguments"] += tc_delta.function.arguments

            if not tool_calls_acc:
                yield {"type": "done", "text": "".join(full_text_parts)}
                return

            if iteration >= settings.chat_max_tool_iterations:
                yield {
                    "type": "error", "code": "loop_limit",
                    "message": "Trop d'étapes nécessaires pour répondre à cette question, réponse interrompue.",
                }
                return

            # Le tour de l'assistant (texte éventuel + appels d'outils) rejoint l'historique,
            # au format OpenAI attendu pour le tour suivant.
            assistant_msg = {
                "role": "assistant",
                "content": "".join(turn_text_parts) or None,
                "tool_calls": [
                    {
                        "id": acc["id"],
                        "type": "function",
                        "function": {"name": acc["name"], "arguments": acc["arguments"]},
                    }
                    for acc in tool_calls_acc.values()
                ],
            }
            messages.append(assistant_msg)

            for acc in tool_calls_acc.values():
                try:
                    args = json.loads(acc["arguments"]) if acc["arguments"] else {}
                except json.JSONDecodeError:
                    args = {}

                yield {"type": "tool_call", "name": acc["name"], "args": args}
                result, success, error_message = await execute_tool(acc["name"], args)

                yield {
                    "type": "tool_result", "name": acc["name"], "success": success,
                    "result": result if success else None, "error": error_message,
                }

                messages.append({
                    "role": "tool",
                    "tool_call_id": acc["id"],
                    "content": json.dumps(result if success else {"error": error_message or "Erreur inconnue"}, ensure_ascii=False, default=str),
                })

    except groq.GroqError as e:
        yield _error_event(e)
    except Exception as e:  # filet de sécurité : jamais laisser planter le stream SSE brut
        yield {"type": "error", "code": "generic", "message": f"Erreur inattendue de l'assistant : {e}"}

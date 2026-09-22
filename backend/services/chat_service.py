import json
import time
from typing import AsyncGenerator

from sqlalchemy.orm import Session

from config import settings
from models.user import User
from models.chat import ChatConversation, ChatMessage, ChatToolAuditLog
from schemas.chat import ChatRequest
from chatbot.tools.base import get_tool
from chatbot.llm_client import run_agent_loop, build_history_contents


async def _execute_tool(db: Session, current_user: User, tool_name: str, args: dict) -> tuple[dict, bool, str | None]:
    """Exécuteur d'outil : RBAC -> validation Pydantic -> handler -> audit.
    Ne lève jamais d'exception : toute erreur devient un message que le modèle peut lire
    et expliquer à l'utilisateur, plutôt qu'un crash du flux SSE."""
    started = time.monotonic()
    tool = get_tool(tool_name)

    def _audit(success: bool, error: str | None):
        db.add(ChatToolAuditLog(
            user_id=current_user.id,
            user_role=current_user.role.value if hasattr(current_user.role, "value") else str(current_user.role),
            tool_name=tool_name,
            arguments=args,
            success=success,
            error_message=error[:500] if error else None,
            duration_ms=int((time.monotonic() - started) * 1000),
        ))
        db.commit()

    if tool is None:
        error = f"Outil inconnu : {tool_name}"
        _audit(False, error)
        return {}, False, error

    user_role = current_user.role.value if hasattr(current_user.role, "value") else str(current_user.role)
    if user_role not in tool.allowed_roles:
        error = f"Le rôle '{user_role}' n'est pas autorisé à utiliser l'outil '{tool_name}'."
        _audit(False, error)
        return {}, False, error

    try:
        params = tool.params_model(**args)
    except Exception as e:
        error = f"Paramètres invalides pour '{tool_name}' : {e}"
        _audit(False, error)
        return {}, False, error

    try:
        result = tool.handler(db, current_user, params)
        _audit(True, None)
        return result, True, None
    except Exception as e:
        error = f"Erreur lors de l'exécution de '{tool_name}' : {e}"
        _audit(False, error)
        return {}, False, error


def _get_or_create_conversation(db: Session, current_user: User, conversation_id: int | None, first_message: str) -> ChatConversation:
    if conversation_id:
        conv = db.query(ChatConversation).filter(
            ChatConversation.id == conversation_id, ChatConversation.user_id == current_user.id
        ).first()
        if conv:
            return conv
    title = (first_message[:57] + "...") if len(first_message) > 60 else first_message
    conv = ChatConversation(user_id=current_user.id, title=title)
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return conv


def _load_history(db: Session, conversation: ChatConversation) -> list[dict]:
    messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.conversation_id == conversation.id)
        .order_by(ChatMessage.id.desc())
        .limit(settings.chat_history_messages)
        .all()
    )
    messages.reverse()
    return [{"role": m.role, "content": m.content} for m in messages]


async def stream_chat(db: Session, current_user: User, req: ChatRequest) -> AsyncGenerator[str, None]:
    conversation = _get_or_create_conversation(db, current_user, req.conversation_id, req.message)
    history_dicts = _load_history(db, conversation)
    history_contents = build_history_contents(history_dicts)

    user_message = req.message
    if req.page_context and req.page_context.machine_id:
        # Contexte de page injecté discrètement dans le message envoyé au modèle,
        # pas affiché à l'utilisateur : permet à "cette machine" de fonctionner.
        user_message = f"{req.message}\n\n[Contexte de la page actuelle : machine_id={req.page_context.machine_id}]"

    db.add(ChatMessage(conversation_id=conversation.id, role="user", content=req.message))
    db.commit()

    yield f"data: {json.dumps({'type': 'conversation', 'conversation_id': conversation.id}, ensure_ascii=False)}\n\n"

    accumulated_text: list[str] = []
    accumulated_tool_calls: list[dict] = []
    pending_calls: dict[str, dict] = {}

    async def execute_tool(name: str, args: dict):
        return await _execute_tool(db, current_user, name, args)

    async for event in run_agent_loop(history_contents, user_message, current_user.role.value if hasattr(current_user.role, "value") else str(current_user.role), execute_tool):
        if event["type"] == "text_delta":
            accumulated_text.append(event["text"])
        elif event["type"] == "tool_call":
            pending_calls[event["name"]] = {"name": event["name"], "args": event["args"]}
        elif event["type"] == "tool_result":
            call = pending_calls.pop(event["name"], {"name": event["name"], "args": {}})
            accumulated_tool_calls.append({
                "name": event["name"], "args": call.get("args", {}),
                "result": event.get("result"), "error": event.get("error"),
            })

        yield f"data: {json.dumps(event, ensure_ascii=False, default=str)}\n\n"

    final_text = "".join(accumulated_text)
    db.add(ChatMessage(
        conversation_id=conversation.id, role="assistant",
        content=final_text or None,
        tool_calls=accumulated_tool_calls or None,
    ))
    db.commit()

    yield "event: close\ndata: {}\n\n"

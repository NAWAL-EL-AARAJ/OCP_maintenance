"""Tests de l'endpoint /api/chat avec un LLM factice (pas d'appel réseau réel à
Gemini) : streaming SSE, persistance en base, rate limiting, et rejet non-authentifié."""
import json
import pytest

import services.chat_service as chat_service_module
from models.chat import ChatConversation, ChatMessage


async def _fake_llm_no_tools(history, user_message, role, execute_tool):
    yield {"type": "text_delta", "text": "Bonjour, "}
    yield {"type": "text_delta", "text": "voici ta réponse."}
    yield {"type": "done", "text": "Bonjour, voici ta réponse."}


async def _fake_llm_with_tool_call(history, user_message, role, execute_tool):
    yield {"type": "tool_call", "name": "list_machines", "args": {}}
    result, success, error = await execute_tool("list_machines", {})
    yield {"type": "tool_result", "name": "list_machines", "success": success, "result": result, "error": error}
    yield {"type": "text_delta", "text": "Voilà tes machines."}
    yield {"type": "done", "text": "Voilà tes machines."}


async def _fake_llm_quota_error(history, user_message, role, execute_tool):
    yield {"type": "error", "code": "quota", "message": "Quota Gemini atteint pour le moment — réessaie dans une minute."}


def _parse_sse(raw_text: str) -> list[dict]:
    events = []
    for block in raw_text.split("\n\n"):
        for line in block.splitlines():
            if line.startswith("data: "):
                payload = line[len("data: "):]
                if payload.strip() and payload.strip() != "{}":
                    events.append(json.loads(payload))
    return events


def test_chat_requires_authentication(app_client):
    resp = app_client.post("/api/chat", json={"message": "Salut"})
    assert resp.status_code in (401, 403)


def test_chat_streams_and_persists(app_client, db_session, maintenance_user, auth_headers, monkeypatch):
    monkeypatch.setattr(chat_service_module, "run_agent_loop", _fake_llm_no_tools)

    resp = app_client.post("/api/chat", json={"message": "Salut"}, headers=auth_headers(maintenance_user))
    assert resp.status_code == 200
    events = _parse_sse(resp.text)

    types_seen = [e["type"] for e in events]
    assert "conversation" in types_seen
    assert "text_delta" in types_seen
    assert "done" in types_seen

    conv = db_session.query(ChatConversation).filter(ChatConversation.user_id == maintenance_user.id).first()
    assert conv is not None
    messages = db_session.query(ChatMessage).filter(ChatMessage.conversation_id == conv.id).order_by(ChatMessage.id).all()
    assert [m.role for m in messages] == ["user", "assistant"]
    assert messages[0].content == "Salut"
    assert messages[1].content == "Bonjour, voici ta réponse."


def test_chat_with_tool_call_persists_tool_calls(app_client, db_session, maintenance_user, auth_headers, monkeypatch, sample_machine):
    monkeypatch.setattr(chat_service_module, "run_agent_loop", _fake_llm_with_tool_call)

    resp = app_client.post("/api/chat", json={"message": "Liste les machines"}, headers=auth_headers(maintenance_user))
    assert resp.status_code == 200
    events = _parse_sse(resp.text)
    assert any(e["type"] == "tool_call" and e["name"] == "list_machines" for e in events)
    assert any(e["type"] == "tool_result" and e["success"] for e in events)

    conv = db_session.query(ChatConversation).filter(ChatConversation.user_id == maintenance_user.id).first()
    assistant_msg = db_session.query(ChatMessage).filter(
        ChatMessage.conversation_id == conv.id, ChatMessage.role == "assistant"
    ).first()
    assert assistant_msg.tool_calls is not None
    assert assistant_msg.tool_calls[0]["name"] == "list_machines"


def test_chat_continues_existing_conversation(app_client, db_session, maintenance_user, auth_headers, monkeypatch):
    monkeypatch.setattr(chat_service_module, "run_agent_loop", _fake_llm_no_tools)
    headers = auth_headers(maintenance_user)

    r1 = app_client.post("/api/chat", json={"message": "Premier message"}, headers=headers)
    conv_id = _parse_sse(r1.text)[0]["conversation_id"]

    r2 = app_client.post("/api/chat", json={"message": "Deuxième message", "conversation_id": conv_id}, headers=headers)
    events2 = _parse_sse(r2.text)
    assert events2[0]["conversation_id"] == conv_id

    conv = db_session.query(ChatConversation).filter(ChatConversation.id == conv_id).first()
    assert len(conv.messages) == 4  # 2 messages user + 2 assistant


def test_chat_llm_error_event_is_streamed(app_client, maintenance_user, auth_headers, monkeypatch):
    monkeypatch.setattr(chat_service_module, "run_agent_loop", _fake_llm_quota_error)
    resp = app_client.post("/api/chat", json={"message": "Salut"}, headers=auth_headers(maintenance_user))
    events = _parse_sse(resp.text)
    error_events = [e for e in events if e["type"] == "error"]
    assert len(error_events) == 1
    assert error_events[0]["code"] == "quota"


def test_conversation_isolated_per_user(app_client, db_session, maintenance_user, admin_user, auth_headers, monkeypatch):
    monkeypatch.setattr(chat_service_module, "run_agent_loop", _fake_llm_no_tools)

    r1 = app_client.post("/api/chat", json={"message": "message agent"}, headers=auth_headers(maintenance_user))
    conv_id = _parse_sse(r1.text)[0]["conversation_id"]

    # L'admin ne doit pas pouvoir lire la conversation de l'agent
    resp = app_client.get(f"/api/chat/conversations/{conv_id}", headers=auth_headers(admin_user))
    assert resp.status_code == 404


def test_rate_limit_blocks_after_threshold(app_client, maintenance_user, auth_headers, monkeypatch):
    monkeypatch.setattr(chat_service_module, "run_agent_loop", _fake_llm_no_tools)
    headers = auth_headers(maintenance_user)

    from config import settings
    for _ in range(settings.chat_rate_limit_per_minute):
        resp = app_client.post("/api/chat", json={"message": "spam"}, headers=headers)
        assert resp.status_code == 200

    resp = app_client.post("/api/chat", json={"message": "un de trop"}, headers=headers)
    assert resp.status_code == 429
    assert "Retry-After" in resp.headers

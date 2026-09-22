"""Tests de l'adaptateur Groq (chatbot/llm_client.py) : format des tools OpenAI,
accumulation des tool_calls streamés, boucle agent <-> outils, et mapping des
erreurs Groq (429, auth, timeout...) vers des événements clairs pour le chat."""
from types import SimpleNamespace
from unittest.mock import AsyncMock
import pytest
import groq

import chatbot.llm_client as llm_client
from chatbot.llm_client import run_agent_loop, build_history_contents, _build_tools


def _chunk(content=None, tool_calls=None, finish_reason=None):
    return SimpleNamespace(choices=[SimpleNamespace(
        delta=SimpleNamespace(content=content, tool_calls=tool_calls),
        finish_reason=finish_reason,
    )])


def _tool_call_delta(index, id=None, name=None, arguments=None):
    return SimpleNamespace(index=index, id=id, function=SimpleNamespace(name=name, arguments=arguments))


async def _astream(chunks):
    for c in chunks:
        yield c


def _patch_client(monkeypatch, streams_or_exception):
    """streams_or_exception : liste de générateurs async (un par appel à create()),
    ou une exception à lever au premier appel."""
    fake_client = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=AsyncMock())))
    if isinstance(streams_or_exception, Exception):
        fake_client.chat.completions.create.side_effect = streams_or_exception
    else:
        fake_client.chat.completions.create.side_effect = streams_or_exception
    monkeypatch.setattr(llm_client, "_get_client", lambda: fake_client)
    return fake_client


async def _dummy_execute_tool(name, args):
    return {"ok": True, "tool": name, "args": args}, True, None


def test_build_history_contents_maps_roles_directly():
    messages = [{"role": "user", "content": "salut"}, {"role": "assistant", "content": "bonjour"}]
    result = build_history_contents(messages)
    assert result == [{"role": "user", "content": "salut"}, {"role": "assistant", "content": "bonjour"}]


def test_build_history_contents_skips_empty_content():
    messages = [{"role": "assistant", "content": None}, {"role": "user", "content": "salut"}]
    result = build_history_contents(messages)
    assert result == [{"role": "user", "content": "salut"}]


def test_build_tools_openai_format():
    tools = _build_tools("maintenance")
    assert tools is not None
    names = {t["function"]["name"] for t in tools}
    assert "list_machines" in names
    sample = next(t for t in tools if t["function"]["name"] == "get_machine_status")
    assert sample["type"] == "function"
    assert "machine_id" in sample["function"]["parameters"]["properties"]


@pytest.mark.asyncio
async def test_run_agent_loop_plain_text_no_tools(monkeypatch):
    stream = _astream([
        _chunk(content="Bonjour"),
        _chunk(content=", ça va."),
        _chunk(finish_reason="stop"),
    ])
    _patch_client(monkeypatch, [stream])

    events = [e async for e in run_agent_loop([], "Salut", "maintenance", _dummy_execute_tool)]
    types_seen = [e["type"] for e in events]
    assert types_seen == ["text_delta", "text_delta", "done"]
    assert events[-1]["text"] == "Bonjour, ça va."


@pytest.mark.asyncio
async def test_run_agent_loop_single_tool_call_then_answer(monkeypatch):
    stream1 = _astream([
        _chunk(tool_calls=[_tool_call_delta(0, id="call_1", name="list_machines", arguments="{}")]),
        _chunk(finish_reason="tool_calls"),
    ])
    stream2 = _astream([
        _chunk(content="Voici tes machines."),
        _chunk(finish_reason="stop"),
    ])
    fake_client = _patch_client(monkeypatch, [stream1, stream2])

    events = [e async for e in run_agent_loop([], "Liste les machines", "maintenance", _dummy_execute_tool)]
    types_seen = [e["type"] for e in events]
    assert types_seen == ["tool_call", "tool_result", "text_delta", "done"]
    assert events[0]["name"] == "list_machines"
    assert events[0]["args"] == {}
    assert events[1]["success"] is True
    assert events[1]["result"] == {"ok": True, "tool": "list_machines", "args": {}}

    # Le 2e appel au modèle doit contenir le tour assistant (tool_calls) + la réponse "tool"
    second_call_messages = fake_client.chat.completions.create.call_args_list[1].kwargs["messages"]
    roles = [m["role"] for m in second_call_messages]
    assert roles[-2:] == ["assistant", "tool"]
    assert second_call_messages[-1]["tool_call_id"] == "call_1"


@pytest.mark.asyncio
async def test_run_agent_loop_accumulates_fragmented_tool_call_arguments(monkeypatch):
    """Les arguments d'un tool call peuvent arriver en plusieurs morceaux (norme OpenAI)."""
    stream1 = _astream([
        _chunk(tool_calls=[_tool_call_delta(0, id="call_1", name="get_machine_status")]),
        _chunk(tool_calls=[_tool_call_delta(0, arguments='{"machine_id"')]),
        _chunk(tool_calls=[_tool_call_delta(0, arguments=':1}')]),
        _chunk(finish_reason="tool_calls"),
    ])
    stream2 = _astream([_chunk(content="ok"), _chunk(finish_reason="stop")])
    _patch_client(monkeypatch, [stream1, stream2])

    events = [e async for e in run_agent_loop([], "Etat machine 1", "maintenance", _dummy_execute_tool)]
    tool_call_event = next(e for e in events if e["type"] == "tool_call")
    assert tool_call_event["args"] == {"machine_id": 1}


@pytest.mark.asyncio
async def test_run_agent_loop_loop_limit(monkeypatch):
    from config import settings

    def always_tool_call_stream():
        return _astream([
            _chunk(tool_calls=[_tool_call_delta(0, id="call_x", name="list_machines", arguments="{}")]),
            _chunk(finish_reason="tool_calls"),
        ])

    streams = [always_tool_call_stream() for _ in range(settings.chat_max_tool_iterations + 1)]
    _patch_client(monkeypatch, streams)

    events = [e async for e in run_agent_loop([], "boucle infinie", "maintenance", _dummy_execute_tool)]
    assert events[-1]["type"] == "error"
    assert events[-1]["code"] == "loop_limit"


@pytest.mark.asyncio
async def test_run_agent_loop_maps_rate_limit_error(monkeypatch):
    import httpx
    fake_response = httpx.Response(status_code=429, request=httpx.Request("POST", "https://api.groq.com"))
    exc = groq.RateLimitError("rate limited", response=fake_response, body=None)
    _patch_client(monkeypatch, exc)

    events = [e async for e in run_agent_loop([], "salut", "maintenance", _dummy_execute_tool)]
    assert len(events) == 1
    assert events[0]["type"] == "error"
    assert events[0]["code"] == "quota"


@pytest.mark.asyncio
async def test_run_agent_loop_maps_auth_error(monkeypatch):
    import httpx
    fake_response = httpx.Response(status_code=401, request=httpx.Request("POST", "https://api.groq.com"))
    exc = groq.AuthenticationError("bad key", response=fake_response, body=None)
    _patch_client(monkeypatch, exc)

    events = [e async for e in run_agent_loop([], "salut", "maintenance", _dummy_execute_tool)]
    assert events[0]["code"] == "blocked"


@pytest.mark.asyncio
async def test_run_agent_loop_maps_mid_stream_tool_validation_error(monkeypatch):
    """Régression : observé en conditions réelles sur openai/gpt-oss-20b — Groq valide
    les arguments générés par le modèle contre le schéma de l'outil PENDANT le streaming,
    et coupe le flux (raise groq.APIError) si le modèle a produit une valeur hors schéma
    (ex: un status hors de l'enum). L'erreur doit rester lisible, pas juste 'generic'."""
    import httpx

    async def failing_stream():
        yield _chunk(content="")
        raise groq.APIError(
            "Tool call validation failed: tool call validation failed: parameters for "
            "tool list_machines did not match schema: errors: [`/status`: value must be "
            "one of 'Bon état', 'Surveillance', 'Critique']",
            request=httpx.Request("POST", "https://api.groq.com/openai/v1/chat/completions"),
            body=None,
        )

    _patch_client(monkeypatch, [failing_stream()])
    events = [e async for e in run_agent_loop([], "compare les machines", "admin", _dummy_execute_tool)]
    assert len(events) == 1
    assert events[0]["type"] == "error"
    assert events[0]["code"] == "model_tool_error"
    assert "invalide" in events[0]["message"]


@pytest.mark.asyncio
async def test_run_agent_loop_maps_unknown_exception(monkeypatch):
    _patch_client(monkeypatch, RuntimeError("panne réseau imprévue"))
    events = [e async for e in run_agent_loop([], "salut", "maintenance", _dummy_execute_tool)]
    assert events[0]["type"] == "error"
    assert events[0]["code"] == "generic"

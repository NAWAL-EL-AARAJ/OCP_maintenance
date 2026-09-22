"""Tests de l'exécuteur d'outils du chat_service : RBAC appliqué réellement à
l'exécution (pas juste déclaré), validation des paramètres, et journal d'audit
écrit dans tous les cas (succès comme échec)."""
import pytest

from services.chat_service import _execute_tool
from models.chat import ChatToolAuditLog
from chatbot.tools.base import TOOL_REGISTRY, Tool
from pydantic import BaseModel


@pytest.mark.asyncio
async def test_execute_tool_success_logs_audit(db_session, maintenance_user, sample_machine):
    result, success, error = await _execute_tool(db_session, maintenance_user, "list_machines", {})
    assert success is True
    assert error is None
    assert result["total"] == 1

    logs = db_session.query(ChatToolAuditLog).filter(ChatToolAuditLog.tool_name == "list_machines").all()
    assert len(logs) == 1
    assert logs[0].success is True
    assert logs[0].user_id == maintenance_user.id


@pytest.mark.asyncio
async def test_execute_tool_unknown_tool(db_session, maintenance_user):
    result, success, error = await _execute_tool(db_session, maintenance_user, "outil_qui_nexiste_pas", {})
    assert success is False
    assert "inconnu" in error.lower()
    logs = db_session.query(ChatToolAuditLog).filter(ChatToolAuditLog.tool_name == "outil_qui_nexiste_pas").all()
    assert len(logs) == 1 and logs[0].success is False


@pytest.mark.asyncio
async def test_execute_tool_rbac_rejection_is_logged(db_session, maintenance_user):
    class P(BaseModel):
        pass
    TOOL_REGISTRY["_fake_admin_tool"] = Tool(
        name="_fake_admin_tool", description="x", params_model=P,
        allowed_roles=["admin"], handler=lambda db, u, p: {"secret": True},
    )
    try:
        result, success, error = await _execute_tool(db_session, maintenance_user, "_fake_admin_tool", {})
        assert success is False
        assert "n'est pas autorisé" in error

        logs = db_session.query(ChatToolAuditLog).filter(ChatToolAuditLog.tool_name == "_fake_admin_tool").all()
        assert len(logs) == 1
        assert logs[0].success is False
        assert logs[0].user_role == "maintenance"
    finally:
        del TOOL_REGISTRY["_fake_admin_tool"]


@pytest.mark.asyncio
async def test_execute_tool_invalid_params_rejected(db_session, maintenance_user):
    # machine_id est requis pour get_machine_status
    result, success, error = await _execute_tool(db_session, maintenance_user, "get_machine_status", {})
    assert success is False
    assert "invalides" in error.lower()


@pytest.mark.asyncio
async def test_execute_tool_handler_exception_does_not_raise(db_session, maintenance_user):
    class P(BaseModel):
        pass

    def _boom(db, user, params):
        raise RuntimeError("panne simulée")

    TOOL_REGISTRY["_fake_boom_tool"] = Tool(
        name="_fake_boom_tool", description="x", params_model=P,
        allowed_roles=["admin", "maintenance"], handler=_boom,
    )
    try:
        result, success, error = await _execute_tool(db_session, maintenance_user, "_fake_boom_tool", {})
        assert success is False
        assert "panne simulée" in error
    finally:
        del TOOL_REGISTRY["_fake_boom_tool"]

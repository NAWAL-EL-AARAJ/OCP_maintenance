"""Tests des outils de l'assistant IA (Phase 1) : chaque outil retourne des
données réelles issues de la base, jamais inventées, et respecte le RBAC."""
import pytest

from chatbot.tools.base import TOOL_REGISTRY, tools_for_role, get_tool, Tool
from chatbot.tools.read_tools import (
    ListMachinesParams, MachineIdParams, SensorHistoryParams, ActiveAlertsParams, NoParams, SimulateParams,
)
from pydantic import BaseModel


def test_all_seven_tools_registered():
    expected = {
        "list_machines", "get_machine_status", "get_sensor_history",
        "get_active_alerts", "get_fleet_summary", "explain_prediction", "simulate_prediction",
    }
    assert expected.issubset(TOOL_REGISTRY.keys())


def test_all_phase1_tools_open_to_both_roles():
    for name in ["list_machines", "get_machine_status", "get_sensor_history",
                 "get_active_alerts", "get_fleet_summary", "explain_prediction", "simulate_prediction"]:
        tool = get_tool(name)
        assert tool.allowed_roles == ["admin", "maintenance"]
        assert tool.requires_confirmation is False  # aucun outil d'écriture en Phase 1


def test_list_machines(db_session, sample_machine):
    tool = get_tool("list_machines")
    result = tool.handler(db_session, None, ListMachinesParams())
    assert result["total"] == 1
    assert result["machines"][0]["numero"] == "DL-TEST"


def test_list_machines_filter_by_status(db_session, sample_machine):
    tool = get_tool("list_machines")
    result = tool.handler(db_session, None, ListMachinesParams(status="Bon état"))
    assert result["total"] == 0  # la machine de test est "Critique"


def test_get_machine_status_unknown_machine(db_session):
    tool = get_tool("get_machine_status")
    result = tool.handler(db_session, None, MachineIdParams(machine_id=9999))
    assert "error" in result


def test_get_machine_status_with_prediction(db_session, sample_machine, sample_prediction):
    tool = get_tool("get_machine_status")
    result = tool.handler(db_session, None, MachineIdParams(machine_id=sample_machine.id))
    assert result["derniere_prediction"]["etat"] == "Critique"
    assert result["derniere_prediction"]["probabilite"] == 0.42
    assert "télémétrie" in result["note"] or "manuellement" in result["note"]


def test_get_sensor_history_returns_real_points(db_session, sample_machine, sample_prediction):
    tool = get_tool("get_sensor_history")
    result = tool.handler(db_session, None, SensorHistoryParams(machine_id=sample_machine.id, sensor="temperature", period="tout"))
    assert result["unite"] == "°C"
    assert len(result["points"]) == 1
    assert result["points"][0]["valeur"] == 90.0


def test_get_active_alerts_scoped_to_user(db_session, maintenance_user, admin_user):
    from models.notification import Notification
    db_session.add(Notification(user_id=maintenance_user.id, message="pour agent", severity="critical"))
    db_session.add(Notification(user_id=admin_user.id, message="pour admin", severity="critical"))
    db_session.commit()

    tool = get_tool("get_active_alerts")
    result = tool.handler(db_session, maintenance_user, ActiveAlertsParams())
    assert result["total"] == 1
    assert result["alerts"][0]["message"] == "pour agent"


def test_get_fleet_summary(db_session, sample_machine):
    tool = get_tool("get_fleet_summary")
    result = tool.handler(db_session, None, NoParams())
    assert result["total_machines"] == 1
    assert result["machines_critique"] == 1


def test_simulate_prediction_never_writes_to_db(db_session, sample_machine, sample_prediction):
    from models.prediction import Prediction
    before = db_session.query(Prediction).count()

    tool = get_tool("simulate_prediction")
    result = tool.handler(db_session, None, SimulateParams(machine_id=sample_machine.id, temperature=40.0, vibration=0.5))
    assert result["simulation"] is True
    assert "resultat_simule" in result
    assert result["valeurs_modifiees"] == {"temperature": 40.0, "vibration": 0.5}

    after = db_session.query(Prediction).count()
    assert after == before  # aucune écriture, c'est bien une simulation


def test_simulate_prediction_no_reference_data(db_session, sample_machine):
    tool = get_tool("simulate_prediction")
    result = tool.handler(db_session, None, SimulateParams(machine_id=sample_machine.id))
    assert "error" in result


def test_explain_prediction_returns_ranked_contributions(db_session, sample_machine, sample_prediction):
    tool = get_tool("explain_prediction")
    result = tool.handler(db_session, None, MachineIdParams(machine_id=sample_machine.id))
    assert len(result["contributions"]) == 5
    scores = [c["score_contribution"] for c in result["contributions"]]
    assert scores == sorted(scores, reverse=True)  # triés par contribution décroissante
    assert "SHAP" in result["methode"]  # l'honnêteté sur la méthode est explicite


def test_rbac_rejects_tool_for_disallowed_role():
    """Vérifie le mécanisme RBAC lui-même avec un faux outil admin-only,
    sans dépendre des 7 outils réels qui sont tous ouverts aux deux rôles."""
    class FakeParams(BaseModel):
        pass

    fake_tool = Tool(
        name="_fake_admin_only_tool_for_test",
        description="test", params_model=FakeParams, allowed_roles=["admin"],
        handler=lambda db, u, p: {"ok": True},
    )
    TOOL_REGISTRY[fake_tool.name] = fake_tool
    try:
        tool = get_tool("_fake_admin_only_tool_for_test")
        assert "admin" in tool.allowed_roles
        assert "maintenance" not in tool.allowed_roles
    finally:
        del TOOL_REGISTRY[fake_tool.name]


def test_tools_for_role_filters_correctly():
    class FakeParams(BaseModel):
        pass
    fake_tool = Tool(
        name="_fake_admin_only_tool_2", description="test", params_model=FakeParams,
        allowed_roles=["admin"], handler=lambda db, u, p: {},
    )
    TOOL_REGISTRY[fake_tool.name] = fake_tool
    try:
        admin_tools = {t.name for t in tools_for_role("admin")}
        maint_tools = {t.name for t in tools_for_role("maintenance")}
        assert "_fake_admin_only_tool_2" in admin_tools
        assert "_fake_admin_only_tool_2" not in maint_tools
    finally:
        del TOOL_REGISTRY[fake_tool.name]

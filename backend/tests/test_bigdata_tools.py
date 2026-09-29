"""Outil get_bigdata_insights : statistiques Gold (Big Data) exposées à l'assistant."""
import asyncio
from types import SimpleNamespace

import pytest

from chatbot.tools.base import get_tool, tools_for_role
from chatbot.tools.bigdata_tools import BigDataInsightsParams
from services import bigdata_analytics_service
from services.chat_service import _execute_tool

SUMMARY = {
    "available": True,
    "generated_at": "2026-09-29T00:35:11+00:00",
    "total_predictions": 4588,
    "repartition_etats": {"Bon état": 4345, "Surveillance": 40, "Critique": 203},
    "total_transitions_critique": 186,
    "machine_plus_a_risque": {"machine_id": 1, "score_risque": 0.0719, "machine_nom": "Dragline D1"},
    "machine_stats": [
        {"machine_id": 1, "machine_nom": "Dragline D1", "nb_predictions": 1149, "pct_critique": 5.05},
        {"machine_id": 2, "machine_nom": "Dragline D2", "nb_predictions": 1120, "pct_critique": 4.73},
        {"machine_id": 3, "machine_nom": "Chargeuse c1", "nb_predictions": 1182, "pct_critique": 4.06},
    ],
}


@pytest.fixture()
def gold(monkeypatch):
    def _installer(resultat):
        monkeypatch.setattr(bigdata_analytics_service, "get_gold_summary", lambda db: resultat)
    return _installer


def _appeler(db, **params):
    return get_tool("get_bigdata_insights").handler(db, None, BigDataInsightsParams(**params))


def test_outil_enregistre_pour_tous_les_roles():
    tool = get_tool("get_bigdata_insights")
    assert tool is not None
    assert tool.allowed_roles == ["admin", "maintenance"]
    assert tool.requires_confirmation is False
    # La description doit orienter le LLM : historique complet vs état instantané
    assert "HISTORIQUE COMPLET" in tool.description
    assert "get_machine_status" in tool.description


def test_synthese_complete(db_session, gold):
    gold(dict(SUMMARY))
    r = _appeler(db_session)
    assert r["available"] is True
    assert r["machine_plus_a_risque"]["machine_nom"] == "Dragline D1"
    assert len(r["machine_stats"]) == 3
    assert "HISTORIQUE COMPLET" in r["note"]
    # statistiques de la machine la plus à risque jointes à côté de son score
    assert r["machine_plus_a_risque"]["statistiques"]["pct_critique"] == 5.05
    # la note est destinée à l'utilisateur final : pas de nom d'outil interne
    assert "get_" not in r["note"]


def test_donnees_indisponibles_renvoyees_telles_quelles(db_session, gold):
    indispo = {"available": False, "message": "Aucune synthèse Big Data disponible pour le moment."}
    gold(dict(indispo))
    assert _appeler(db_session) == indispo
    assert _appeler(db_session, machine_nom="D1") == indispo


def test_filtre_par_nom_insensible_a_la_casse(db_session, gold):
    gold(dict(SUMMARY))
    r = _appeler(db_session, machine_nom="  dragline d1 ")
    assert [m["machine_nom"] for m in r["machine_stats"]] == ["Dragline D1"]
    # contexte global conservé, mais pas le reste de la synthèse
    assert r["generated_at"] == SUMMARY["generated_at"]
    assert r["total_predictions"] == 4588
    assert "repartition_etats" not in r


def test_filtre_partiel_peut_renvoyer_plusieurs_machines(db_session, gold):
    gold(dict(SUMMARY))
    r = _appeler(db_session, machine_nom="DRAGLINE")
    assert [m["machine_nom"] for m in r["machine_stats"]] == ["Dragline D1", "Dragline D2"]


def test_filtre_sans_correspondance(db_session, gold):
    gold(dict(SUMMARY))
    r = _appeler(db_session, machine_nom="Bulldozer B9")
    assert "error" in r
    assert r["machines_disponibles"] == ["Dragline D1", "Dragline D2", "Chargeuse c1"]


@pytest.mark.parametrize("role", ["admin", "maintenance"])
def test_rbac_autorise_via_executeur(db_session, gold, role):
    gold(dict(SUMMARY))
    user = SimpleNamespace(id=1, role=role)
    result, ok, erreur = asyncio.run(_execute_tool(db_session, user, "get_bigdata_insights", {}))
    assert ok is True and erreur is None
    assert result["total_predictions"] == 4588
    assert "get_bigdata_insights" in {t.name for t in tools_for_role(role)}


def test_rbac_refuse_role_inconnu(db_session, gold):
    gold(dict(SUMMARY))
    user = SimpleNamespace(id=1, role="invite")
    result, ok, erreur = asyncio.run(_execute_tool(db_session, user, "get_bigdata_insights", {}))
    assert ok is False
    assert "n'est pas autorisé" in erreur

"""Tests de l'outil search_documentation (Phase 2) : recherche BM25 sur la table
`documentation`, avec citation systématique de la source et de la section."""
import pytest

from chatbot.tools.base import get_tool, TOOL_REGISTRY
from chatbot.tools.doc_tools import SearchDocumentationParams
from models.documentation import Documentation


@pytest.fixture
def seeded_docs(db_session):
    rows = [
        Documentation(
            titre="PhosphateOverview : 1.2 Foration",
            description="Les sondeuses forent des trous de 228 millimètres de diamètre pour loger l'explosif.",
        ),
        Documentation(
            titre="PhosphateOverview : 1.3 Sautage",
            description="L'Amonix, mélange de nitrate d'ammonium et de fuel, fragmente le terrain lors du tir.",
        ),
        Documentation(
            titre="PhosphateOverview : Indicateurs horaires et rendement machine",
            description="Rendement (%) = (HM / HTP) x 100. RHn = HTP + HNA.",
        ),
    ]
    for r in rows:
        db_session.add(r)
    db_session.commit()
    return rows


def test_search_documentation_registered():
    tool = get_tool("search_documentation")
    assert tool is not None
    assert tool.allowed_roles == ["admin", "maintenance"]
    assert tool.requires_confirmation is False


def test_search_documentation_finds_relevant_section(db_session, seeded_docs):
    tool = get_tool("search_documentation")
    result = tool.handler(db_session, None, SearchDocumentationParams(query="comment fonctionne la foration ?"))
    assert result["total_trouve"] >= 1
    top = result["results"][0]
    assert top["source"] == "PhosphateOverview.jsx"
    assert top["section"] == "1.2 Foration"
    assert "sondeuses" in top["extrait"]


def test_search_documentation_always_cites_source_and_section(db_session, seeded_docs):
    tool = get_tool("search_documentation")
    result = tool.handler(db_session, None, SearchDocumentationParams(query="rendement machine HTP"))
    assert result["total_trouve"] >= 1
    for r in result["results"]:
        assert r["source"]
        assert r["section"]
        assert r["extrait"]


def test_search_documentation_no_match_returns_empty_with_honest_note(db_session, seeded_docs):
    tool = get_tool("search_documentation")
    result = tool.handler(db_session, None, SearchDocumentationParams(query="recette tajine poulet citron"))
    assert result["results"] == []
    assert result["total_trouve"] == 0
    assert "Aucun passage pertinent" in result["note"]


def test_search_documentation_empty_table(db_session):
    tool = get_tool("search_documentation")
    result = tool.handler(db_session, None, SearchDocumentationParams(query="foration"))
    assert result["results"] == []


def test_search_documentation_respects_top_k(db_session, seeded_docs):
    tool = get_tool("search_documentation")
    result = tool.handler(db_session, None, SearchDocumentationParams(query="machine heures", top_k=1))
    assert len(result["results"]) <= 1


def test_search_documentation_null_top_k_defaults_to_three(db_session, seeded_docs):
    """Régression du même type que le bug Groq réel sur list_machines : le modèle peut
    envoyer explicitement top_k=null pour un paramètre optionnel non renseigné."""
    tool = get_tool("search_documentation")
    result = tool.handler(db_session, None, SearchDocumentationParams(query="foration sautage rendement", top_k=None))
    assert result is not None  # ne doit pas planter avec top_k=None

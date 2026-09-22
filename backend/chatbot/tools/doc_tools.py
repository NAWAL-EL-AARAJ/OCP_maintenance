"""Outil de recherche documentaire (Phase 2) : search_documentation.

RAG sur la documentation technique existante, actuellement uniquement le contenu de
PhosphateOverview.jsx importé dans la table `documentation` (scripts/seed_documentation.py).
Recherche full-text BM25 en mémoire (chatbot/rag/bm25.py) — pas de text-to-SQL, pas
d'embeddings : le corpus est minuscule et la recherche par mots-clés suffit largement.
Chaque résultat cite toujours sa source (nom du document + section), jamais de réponse
sans citation vérifiable.
"""
from typing import Optional

from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from chatbot.tools.base import register_tool
from chatbot.rag.corpus import build_corpus
from chatbot.rag.bm25 import BM25, tokenize

BOTH_ROLES = ["admin", "maintenance"]


class SearchDocumentationParams(BaseModel):
    query: str = Field(..., description="La question ou les mots-clés à chercher dans la documentation technique.")
    top_k: Optional[int] = Field(3, description="Nombre maximum de passages à renvoyer (par défaut 3).")


def _search_documentation(db: Session, current_user, params: SearchDocumentationParams) -> dict:
    top_k = params.top_k if params.top_k and params.top_k > 0 else 3
    chunks = build_corpus(db)
    if not chunks:
        return {"query": params.query, "results": [], "note": "Aucune documentation disponible dans le système."}

    index = BM25([tokenize(c.content + " " + c.section) for c in chunks])
    ranked = index.top_n(params.query, n=top_k)

    results = [
        {
            "source": chunks[r.index].source,
            "section": chunks[r.index].section,
            "extrait": chunks[r.index].content,
            "pertinence": round(r.score, 2),
        }
        for r in ranked
    ]
    return {
        "query": params.query,
        "results": results,
        "total_trouve": len(results),
        "note": (
            "Recherche par mots-clés (BM25) dans la documentation technique interne. "
            "Cite toujours la source et la section indiquées pour chaque passage utilisé."
            if results else
            "Aucun passage pertinent trouvé dans la documentation pour cette recherche — "
            "ne pas inventer de réponse, dire clairement que l'information n'est pas disponible."
        ),
    }


register_tool(
    name="search_documentation",
    description=(
        "Recherche dans la documentation technique interne (processus d'extraction et de "
        "valorisation du phosphate, machines et équipements, indicateurs de rendement, "
        "organisation du gisement). Utilise cet outil pour toute question sur le fonctionnement "
        "général, un procédé, une étape, ou une définition — PAS pour l'état ou les mesures "
        "d'une machine précise (utilise plutôt get_machine_status ou get_sensor_history)."
    ),
    params_model=SearchDocumentationParams,
    allowed_roles=BOTH_ROLES,
)(_search_documentation)

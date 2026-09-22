"""Construit le corpus de recherche pour search_documentation à partir de la table
`documentation` (elle-même importée depuis PhosphateOverview.jsx via
scripts/seed_documentation.py — voir ce script pour la Phase 2 du brief).

Reconstruit à chaque appel : le corpus est minuscule (quelques dizaines de lignes au
maximum) donc le coût est négligeable, et ça garantit que le résultat reflète toujours
le contenu réel de la table (si un admin modifie une rubrique de documentation via
l'API existante, la recherche le voit immédiatement, sans invalidation de cache)."""
from dataclasses import dataclass
from typing import Optional

from sqlalchemy.orm import Session

from services import documentation_service

SOURCE_PREFIX = "PhosphateOverview : "


@dataclass
class DocChunk:
    doc_id: int
    source: str
    section: str
    content: str


def _source_and_section(titre: str) -> tuple[str, str]:
    if titre.startswith(SOURCE_PREFIX):
        return "PhosphateOverview.jsx", titre[len(SOURCE_PREFIX):]
    return "Documentation interne", titre


def build_corpus(db: Session) -> list[DocChunk]:
    rows = documentation_service.get_all(db)
    chunks = []
    for row in rows:
        source, section = _source_and_section(row.titre)
        parts = [row.description or ""]
        if row.machines_utilisees:
            parts.append(f"Machines concernées : {row.machines_utilisees}.")
        if row.recommandations:
            parts.append(f"Recommandations : {row.recommandations}")
        chunks.append(
            DocChunk(
                doc_id=row.id,
                source=source,
                section=section,
                content="\n".join(p for p in parts if p),
            )
        )
    return chunks

"""Recherche full-text BM25 (Okapi), implémentation minimaliste en mémoire, sans
dépendance externe.

Choix volontaire pour la Phase 2 de l'Assistant Maintenance (search_documentation) :
le corpus indexé (contenu de PhosphateOverview.jsx, ~15 sections) est minuscule, donc
pas besoin d'embeddings ni de moteur de recherche externe. La base est MySQL/MariaDB
(pas PostgreSQL), donc l'option "FULLTEXT PostgreSQL" évoquée dans le brief initial
n'est pas disponible ; on évite aussi de dépendre de la syntaxe FULLTEXT propre à
MariaDB pour rester portable. BM25 en mémoire, recalculé à chaque appel (corpus
minuscule => coût négligeable, toujours à jour si la documentation est modifiée),
est la solution la plus simple qui respecte l'exigence "jamais inventer de données" :
seuls des passages réels, avec leur source, sont renvoyés.
"""
import math
import re
from dataclasses import dataclass
from typing import Sequence

_TOKEN_RE = re.compile(r"[^\W\d_]+|\d+", re.UNICODE)

# Mots vides français très courants : les exclure améliore la pertinence du score
# BM25 sur un corpus aussi petit (sinon "le", "de", "la" dominent le score).
_STOPWORDS = {
    "le", "la", "les", "un", "une", "des", "de", "du", "et", "en", "au", "aux",
    "ce", "ces", "cet", "cette", "est", "sont", "il", "elle", "ils", "elles",
    "qui", "que", "quoi", "dont", "où", "pour", "par", "sur", "dans", "avec",
    "sans", "plus", "ou", "à", "son", "sa", "ses", "se", "ne", "pas", "d",
    "l", "s", "c", "n", "on", "être", "avoir",
}


def tokenize(text: str) -> list[str]:
    if not text:
        return []
    tokens = _TOKEN_RE.findall(text.lower())
    return [t for t in tokens if t not in _STOPWORDS and len(t) > 1]


@dataclass
class BM25Result:
    index: int
    score: float


class BM25:
    """BM25 Okapi standard (k1=1.5, b=0.75) sur une liste de documents pré-tokenisés."""

    def __init__(self, documents_tokens: Sequence[list[str]], k1: float = 1.5, b: float = 0.75):
        self.k1 = k1
        self.b = b
        self.docs = list(documents_tokens)
        self.n_docs = len(self.docs)
        self.doc_lens = [len(d) for d in self.docs]
        self.avgdl = (sum(self.doc_lens) / self.n_docs) if self.n_docs else 0.0

        self.doc_freqs: list[dict[str, int]] = []
        df: dict[str, int] = {}
        for doc in self.docs:
            freqs: dict[str, int] = {}
            for term in doc:
                freqs[term] = freqs.get(term, 0) + 1
            self.doc_freqs.append(freqs)
            for term in freqs:
                df[term] = df.get(term, 0) + 1

        self.idf: dict[str, float] = {}
        for term, freq in df.items():
            # IDF façon Okapi BM25 (avec le +1 qui évite les IDF négatifs sur un
            # terme présent dans presque tous les documents).
            self.idf[term] = math.log(1 + (self.n_docs - freq + 0.5) / (freq + 0.5))

    def get_scores(self, query_tokens: list[str]) -> list[float]:
        scores = [0.0] * self.n_docs
        if self.n_docs == 0:
            return scores
        for term in query_tokens:
            idf = self.idf.get(term)
            if idf is None:
                continue
            for i, freqs in enumerate(self.doc_freqs):
                f = freqs.get(term, 0)
                if f == 0:
                    continue
                dl = self.doc_lens[i]
                denom = f + self.k1 * (1 - self.b + self.b * dl / (self.avgdl or 1))
                scores[i] += idf * (f * (self.k1 + 1)) / denom
        return scores

    def top_n(self, query: str, n: int = 3) -> list[BM25Result]:
        query_tokens = tokenize(query)
        if not query_tokens:
            return []
        scores = self.get_scores(query_tokens)
        ranked = sorted(
            (BM25Result(index=i, score=s) for i, s in enumerate(scores) if s > 0),
            key=lambda r: r.score,
            reverse=True,
        )
        return ranked[:n]

"""Tests unitaires du moteur BM25 en mémoire (chatbot/rag/bm25.py), indépendants de
la base de données."""
from chatbot.rag.bm25 import BM25, tokenize


def test_tokenize_lowercases_and_strips_stopwords():
    tokens = tokenize("Le Décapage et la Foration sont des étapes de l'extraction.")
    assert "le" not in tokens
    assert "décapage" in tokens
    assert "foration" in tokens
    assert "des" not in tokens


def test_tokenize_empty_string():
    assert tokenize("") == []
    assert tokenize(None) == []


def test_bm25_ranks_most_relevant_document_first():
    docs = [
        tokenize("La foration consiste à forer des trous avec une sondeuse électrique."),
        tokenize("Le sautage utilise des explosifs pour fragmenter le terrain."),
        tokenize("Le transport interne achemine le phosphate par pipeline ou convoyeur."),
    ]
    index = BM25(docs)
    results = index.top_n("Comment fonctionne la foration avec la sondeuse ?", n=3)
    assert results, "doit trouver au moins un résultat"
    assert results[0].index == 0  # le document sur la foration doit arriver en premier


def test_bm25_returns_nothing_for_unrelated_query():
    docs = [tokenize("La foration consiste à forer des trous.")]
    index = BM25(docs)
    results = index.top_n("recette de cuisine chocolat", n=3)
    assert results == []


def test_bm25_empty_corpus():
    index = BM25([])
    assert index.top_n("foration", n=3) == []


def test_bm25_respects_top_n():
    docs = [
        tokenize("foration sondeuse trou"),
        tokenize("foration percussion rotation"),
        tokenize("foration roto-percussive terrain"),
        tokenize("sautage explosif amonix"),
    ]
    index = BM25(docs)
    results = index.top_n("foration", n=2)
    assert len(results) == 2

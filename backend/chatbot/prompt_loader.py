import os

_PROMPT_PATH = os.path.join(os.path.dirname(__file__), "system_prompt.md")
_cache: str | None = None


def get_system_prompt() -> str:
    """Lit chatbot/system_prompt.md. Mis en cache après la première lecture —
    redémarrer le serveur (ou le --reload d'uvicorn) suffit après une modification."""
    global _cache
    if _cache is None:
        with open(_PROMPT_PATH, "r", encoding="utf-8") as f:
            _cache = f.read()
    return _cache

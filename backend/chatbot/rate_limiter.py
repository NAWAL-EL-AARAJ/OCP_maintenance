"""Rate limiting en mémoire, par utilisateur. Volontairement simple (pas de Redis) :
un seul processus uvicorn en dev/petit déploiement. Si l'app tourne un jour sur
plusieurs workers, ce compteur ne sera plus partagé entre eux — à migrer vers
Redis à ce moment-là."""
import time
from collections import defaultdict, deque
from threading import Lock

from config import settings

_hits: dict[int, deque] = defaultdict(deque)
_lock = Lock()


def check_rate_limit(user_id: int) -> tuple[bool, int]:
    """Retourne (autorisé, secondes_avant_prochain_essai)."""
    now = time.time()
    window = 60.0
    limit = settings.chat_rate_limit_per_minute

    with _lock:
        q = _hits[user_id]
        while q and now - q[0] > window:
            q.popleft()

        if len(q) >= limit:
            retry_after = int(window - (now - q[0])) + 1
            return False, retry_after

        q.append(now)
        return True, 0


def reset_rate_limits() -> None:
    """Réservé aux tests : vide le compteur en mémoire entre deux tests."""
    with _lock:
        _hits.clear()

#!/bin/sh
set -e

echo "[entrypoint] Attente de la base de données..."
python - <<'PY'
import sys
import time

from sqlalchemy import create_engine
from config import settings

for attempt in range(1, 31):
    try:
        create_engine(settings.database_url).connect().close()
        print("[entrypoint] Base de données prête.")
        break
    except Exception as exc:
        print(f"[entrypoint] Base pas encore prête ({exc}) — tentative {attempt}/30")
        time.sleep(2)
else:
    sys.exit("[entrypoint] Base de données indisponible après 60s, abandon.")
PY

echo "[entrypoint] Création des tables (si absentes)..."
python - <<'PY'
from database import Base, engine
import models
Base.metadata.create_all(bind=engine)
PY

# Seul le conteneur de l'API (commande uvicorn) applique les migrations : le simulateur
# partage cette image et ce script, et deux migrations simultanées entreraient en conflit.
if [ "$1" = "uvicorn" ]; then
  echo "[entrypoint] Migrations Alembic..."
  alembic upgrade head || echo "[entrypoint] Migrations Alembic ignorées (échec non bloquant)."
fi

echo "[entrypoint] Import de la documentation (search_documentation)..."
python scripts/seed_documentation.py || echo "[entrypoint] Import de la documentation ignoré (échec non bloquant)."

echo "[entrypoint] Démarrage..."
exec "$@"
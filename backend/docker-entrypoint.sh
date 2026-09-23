#!/bin/sh
# Point d'entrée du conteneur backend : attend que MySQL accepte les connexions
# (au-delà du healthcheck docker-compose, en défense supplémentaire), importe/rafraîchit
# la documentation du chatbot (idempotent), puis démarre l'API. Les tables sont créées
# automatiquement par Base.metadata.create_all() au chargement de main.py.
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
import models  # enregistre tous les modèles sur Base avant create_all
Base.metadata.create_all(bind=engine)
PY

echo "[entrypoint] Import de la documentation (search_documentation)..."
python scripts/seed_documentation.py || echo "[entrypoint] Import de la documentation ignoré (échec non bloquant)."

echo "[entrypoint] Démarrage de l'API..."
exec uvicorn main:app --host 0.0.0.0 --port 8000

"""Lecture de la couche Gold (MinIO) produite par le job Spark batch_analytics.py.

Le fichier s3a://gold/summary/summary.json est lu avec boto3 puis enrichi avec les noms
des machines depuis MySQL.
"""
import json
import logging
from functools import lru_cache

import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError
from sqlalchemy.orm import Session

from config import settings
from models.machine import Machine

logger = logging.getLogger("uvicorn.error")

GOLD_BUCKET = "gold"
SUMMARY_KEY = "summary/summary.json"
COMMANDE_BATCH = "docker compose run --rm spark-batch"


@lru_cache(maxsize=1)
def get_s3_client():
    """Client S3 vers MinIO, créé une seule fois. Timeouts courts : si MinIO est arrêté,
    l'API répond vite avec available=false au lieu de rester bloquée."""
    return boto3.client(
        "s3",
        endpoint_url=settings.minio_endpoint,
        aws_access_key_id=settings.minio_access_key,
        aws_secret_access_key=settings.minio_secret_key,
        region_name="us-east-1",  # ignoré par MinIO, mais requis par boto3
        config=Config(
            signature_version="s3v4",
            s3={"addressing_style": "path"},
            connect_timeout=3,
            read_timeout=10,
            retries={"max_attempts": 1},
        ),
    )


def _indisponible(message: str) -> dict:
    return {"available": False, "message": message}


def get_gold_summary(db: Session) -> dict:
    try:
        obj = get_s3_client().get_object(Bucket=GOLD_BUCKET, Key=SUMMARY_KEY)
        summary = json.loads(obj["Body"].read().decode("utf-8"))
    except ClientError as e:
        code = e.response.get("Error", {}).get("Code", "")
        if code in ("NoSuchKey", "NoSuchBucket", "404"):
            return _indisponible(
                f"Aucune synthèse Big Data disponible pour le moment ({GOLD_BUCKET}/{SUMMARY_KEY} introuvable). "
                f"Lance le job Spark batch : {COMMANDE_BATCH}"
            )
        logger.warning(f"Lecture de la couche Gold impossible : {e}")
        return _indisponible(f"Lecture de la couche Gold impossible (erreur MinIO : {code or 'inconnue'}).")
    except (BotoCoreError, OSError) as e:
        logger.warning(f"MinIO injoignable : {e}")
        return _indisponible("Stockage Big Data (MinIO) injoignable. Vérifie que le service minio est démarré.")
    except (json.JSONDecodeError, UnicodeDecodeError) as e:
        logger.warning(f"summary.json illisible : {e}")
        return _indisponible("La synthèse Big Data est illisible (JSON invalide). Relance le job Spark batch.")

    # Noms des machines : une seule requête groupée
    stats = summary.get("machine_stats") or []
    top = summary.get("machine_plus_a_risque") or {}
    ids = {m.get("machine_id") for m in stats} | {top.get("machine_id")}
    ids.discard(None)
    noms = dict(db.query(Machine.id, Machine.nom).filter(Machine.id.in_(ids)).all()) if ids else {}

    for m in stats:
        m["machine_nom"] = noms.get(m.get("machine_id"))
    if top:
        top["machine_nom"] = noms.get(top.get("machine_id"))

    return {"available": True, **summary}

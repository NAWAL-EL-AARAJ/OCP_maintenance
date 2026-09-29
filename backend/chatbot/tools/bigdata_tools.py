"""Outil Big Data de l'assistant Maintenance : statistiques agrégées de la couche Gold.

Comme les autres outils, il ne fait qu'appeler un service existant
(bigdata_analytics_service.get_gold_summary) et renvoie un dict JSON-sérialisable.
"""
from typing import Optional

from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from chatbot.tools.base import register_tool
from services import bigdata_analytics_service

BOTH_ROLES = ["admin", "maintenance"]

NOTE_SOURCE = (
    "Statistiques agrégées sur l'HISTORIQUE COMPLET des mesures (manuelles et capteurs simulés), "
    "calculées périodiquement par le pipeline Big Data (Kafka -> Spark -> MinIO, couche Gold). "
    "Elles datent de 'generated_at' et ne reflètent pas forcément l'état instantané actuel "
    "(pour l'état en cours, il faut consulter la dernière prédiction de la machine)."
)


class BigDataInsightsParams(BaseModel):
    machine_nom: Optional[str] = Field(
        None,
        description=(
            "Nom (ou partie du nom) d'une machine si l'utilisateur en cite une, ex: 'Dragline D1'. "
            "Laisser vide pour la synthèse de tout le parc."
        ),
    )


def _get_bigdata_insights(db: Session, current_user, params: BigDataInsightsParams) -> dict:
    summary = bigdata_analytics_service.get_gold_summary(db)
    if not summary.get("available"):
        return summary  # {"available": false, "message": ...} renvoyé tel quel

    if not params.machine_nom:
        # Joint les statistiques de la machine la plus à risque directement à côté de son score :
        # évite au modèle de devoir la retrouver (et de mal lire une ligne) dans machine_stats.
        top = dict(summary.get("machine_plus_a_risque") or {})
        stats_top = next(
            (m for m in summary.get("machine_stats") or [] if m.get("machine_id") == top.get("machine_id")),
            None,
        )
        if top and stats_top:
            top["statistiques"] = stats_top
        return {**summary, "machine_plus_a_risque": top, "note": NOTE_SOURCE}

    recherche = params.machine_nom.strip().lower()
    stats = summary.get("machine_stats") or []
    trouvees = [m for m in stats if recherche in (m.get("machine_nom") or "").lower()]
    contexte = {
        "available": True,
        "generated_at": summary.get("generated_at"),
        "total_predictions": summary.get("total_predictions"),
        "note": NOTE_SOURCE,
    }
    if not trouvees:
        return {
            **contexte,
            "error": f"Aucune machine ne correspond à '{params.machine_nom}' dans les statistiques Big Data.",
            "machines_disponibles": [m.get("machine_nom") for m in stats if m.get("machine_nom")],
        }
    # Plusieurs correspondances possibles avec une recherche partielle (ex: "dragline")
    return {**contexte, "machine_stats": trouvees}


register_tool(
    name="get_bigdata_insights",
    description=(
        "Statistiques agrégées sur l'HISTORIQUE COMPLET du parc, calculées périodiquement par le pipeline "
        "Big Data (Spark) : nombre de mesures, répartition des états, % de mesures Critique et Surveillance, "
        "nombre de passages en Critique, moyennes et maximums des capteurs par machine, et machine la plus "
        "à risque selon un score calculé sur tout l'historique. À utiliser pour les questions de TENDANCE, "
        "d'historique, de fréquence ou de risque à long terme (ex: 'quelle machine est la plus à risque sur la "
        "durée ?', 'combien de fois la D1 est passée en Critique ?'). Pour l'état ACTUEL ou la dernière "
        "prédiction d'une machine, utiliser plutôt get_machine_status ; pour le résumé instantané du parc, "
        "get_fleet_summary. Paramètre optionnel machine_nom pour ne garder qu'une machine (recherche partielle, "
        "insensible à la casse)."
    ),
    params_model=BigDataInsightsParams,
    allowed_roles=BOTH_ROLES,
)(_get_bigdata_insights)

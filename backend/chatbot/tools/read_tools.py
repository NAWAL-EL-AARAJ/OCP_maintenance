"""Les 7 outils de lecture (Phase 1) de l'assistant Maintenance.

Règle stricte : chaque outil ne fait qu'appeler les services existants
(machine_service, prediction_service, notification_service, dashboard_service,
ml.predictor) et renvoie un dict JSON-sérialisable. Le LLM ne touche jamais la
base directement — pas de text-to-SQL, aucune donnée n'est inventée ici.
"""
import os
from datetime import datetime, timedelta
from typing import Optional, Literal

import pandas as pd
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from chatbot.tools.base import register_tool
from services import machine_service, prediction_service, notification_service, dashboard_service
from ml.predictor import predict, model, FEATURE_NAMES

BOTH_ROLES = ["admin", "maintenance"]

FEATURE_UNITS = {
    "temperature": "°C",
    "vibration": "mm/s",
    "pression": "bar",
    "heures_fonctionnement": "h",
    "regime_horaire": "tr/min",
}

FEATURE_LABELS = {
    "temperature": "Température",
    "vibration": "Vibration",
    "pression": "Pression",
    "heures_fonctionnement": "Heures de fonctionnement",
    "regime_horaire": "Régime horaire",
}


def _etat_str(etat) -> str:
    return etat.value if hasattr(etat, "value") else str(etat)


def _machine_to_dict(m) -> dict:
    return {
        "id": m.id,
        "nom": m.nom,
        "type": m.type,
        "numero": m.numero,
        "site": m.site,
        "date_installation": m.date_installation.isoformat() if m.date_installation else None,
        "etat": _etat_str(m.etat),
    }


def _prediction_to_dict(p) -> dict:
    return {
        "id": p.id,
        "machine_id": p.machine_id,
        "etat": _etat_str(p.etat),
        "probabilite": p.probabilite,
        "recommandations": p.recommandations,
        "temperature": p.temperature,
        "vibration": p.vibration,
        "pression": p.pression,
        "heures_fonctionnement": p.heures_fonctionnement,
        "regime_horaire": p.regime_horaire,
        "created_at": p.created_at.isoformat() if p.created_at else None,
    }


# ============================================================
# 1. list_machines
# ============================================================
class ListMachinesParams(BaseModel):
    type: Optional[str] = Field(None, description="Filtre par type d'engin, ex: 'dragline', 'bulldozer', 'chargeuse'.")
    status: Optional[Literal["Bon état", "Surveillance", "Critique"]] = Field(
        None, description="Filtre par état actuel de la machine."
    )


def _list_machines(db: Session, current_user, params: ListMachinesParams) -> dict:
    machines = machine_service.get_machines(db, etat=params.status, type=params.type, site=None)
    return {"machines": [_machine_to_dict(m) for m in machines], "total": len(machines)}


register_tool(
    name="list_machines",
    description=(
        "Liste les machines du parc, avec filtres optionnels par type d'engin et/ou état. "
        "Pour comparer OU lister TOUTES les machines (ex: 'compare les 3 machines'), appelle cet "
        "outil UNE SEULE FOIS sans filtre — n'appelle jamais cet outil plusieurs fois de suite avec "
        "des états différents pour reconstituer la liste complète."
    ),
    params_model=ListMachinesParams,
    allowed_roles=BOTH_ROLES,
)(_list_machines)


# ============================================================
# 2. get_machine_status
# ============================================================
class MachineIdParams(BaseModel):
    machine_id: int = Field(..., description="Identifiant numérique de la machine.")


def _get_machine_status(db: Session, current_user, params: MachineIdParams) -> dict:
    machine = machine_service.get_machine_by_id(db, params.machine_id)
    if not machine:
        return {"error": f"Aucune machine avec l'id {params.machine_id}."}

    predictions = prediction_service.get_predictions(db, machine_id=params.machine_id)
    derniere = predictions[0] if predictions else None

    return {
        "machine": _machine_to_dict(machine),
        "derniere_prediction": _prediction_to_dict(derniere) if derniere else None,
        "nombre_total_predictions": len(predictions),
        "note": (
            "Les valeurs capteurs proviennent de la dernière mesure saisie manuellement lors "
            "d'une prédiction — il n'y a pas de flux de télémétrie en temps réel dans ce système."
            if derniere else
            "Aucune prédiction n'a encore été effectuée pour cette machine."
        ),
    }


register_tool(
    name="get_machine_status",
    description=(
        "Donne l'état complet d'une machine : dernière prédiction (état de criticité, probabilité, "
        "recommandations), dernières valeurs capteurs saisies, et heures de fonctionnement."
    ),
    params_model=MachineIdParams,
    allowed_roles=BOTH_ROLES,
)(_get_machine_status)


# ============================================================
# 3. get_sensor_history
# ============================================================
class SensorHistoryParams(BaseModel):
    machine_id: int = Field(..., description="Identifiant numérique de la machine.")
    sensor: Literal["temperature", "vibration", "pression", "heures_fonctionnement", "regime_horaire"] = Field(
        ..., description="Le capteur/la mesure à consulter."
    )
    period: Literal["7j", "30j", "90j", "tout"] = Field(
        "30j", description="Période sur laquelle récupérer l'historique."
    )


def _get_sensor_history(db: Session, current_user, params: SensorHistoryParams) -> dict:
    predictions = prediction_service.get_predictions(db, machine_id=params.machine_id)
    if params.period != "tout":
        jours = {"7j": 7, "30j": 30, "90j": 90}[params.period]
        seuil = datetime.utcnow() - timedelta(days=jours)
        predictions = [p for p in predictions if p.created_at and p.created_at >= seuil]

    points = [
        {"date": p.created_at.isoformat(), "valeur": getattr(p, params.sensor)}
        for p in sorted(predictions, key=lambda p: p.created_at)
    ]
    return {
        "machine_id": params.machine_id,
        "sensor": params.sensor,
        "unite": FEATURE_UNITS[params.sensor],
        "periode": params.period,
        "points": points,
        "note": "Chaque point correspond à une mesure saisie lors d'une prédiction, pas à un flux continu.",
    }


register_tool(
    name="get_sensor_history",
    description="Récupère l'historique des valeurs d'un capteur (mesures saisies lors des prédictions) pour une machine sur une période donnée.",
    params_model=SensorHistoryParams,
    allowed_roles=BOTH_ROLES,
)(_get_sensor_history)


# ============================================================
# 4. get_active_alerts
# ============================================================
class ActiveAlertsParams(BaseModel):
    severity: Optional[Literal["info", "warning", "critical"]] = Field(
        None, description="Filtre par sévérité. Les alertes antérieures à cette fonctionnalité n'ont pas de sévérité renseignée."
    )
    unread_only: bool = Field(False, description="Si vrai, ne renvoie que les alertes non lues.")


def _get_active_alerts(db: Session, current_user, params: ActiveAlertsParams) -> dict:
    alerts = notification_service.get_alerts_for_user(
        db, user_id=current_user.id, severity=params.severity, unread_only=params.unread_only
    )
    return {
        "alerts": [
            {
                "id": a.id,
                "message": a.message,
                "lu": a.lu,
                "machine_id": a.machine_id,
                "prediction_id": a.prediction_id,
                "severity": a.severity,
                "created_at": a.created_at.isoformat() if a.created_at else None,
            }
            for a in alerts
        ],
        "total": len(alerts),
        "note": "Uniquement les alertes de l'utilisateur courant (chaque utilisateur ne voit que les siennes).",
    }


register_tool(
    name="get_active_alerts",
    description="Liste les alertes de l'utilisateur courant, avec filtres optionnels par sévérité et/ou non-lues uniquement.",
    params_model=ActiveAlertsParams,
    allowed_roles=BOTH_ROLES,
)(_get_active_alerts)


# ============================================================
# 5. get_fleet_summary
# ============================================================
class NoParams(BaseModel):
    pass


def _get_fleet_summary(db: Session, current_user, params: NoParams) -> dict:
    summary = dashboard_service.get_summary(db)
    stats = dashboard_service.get_stats(db)
    return {**summary, **stats, "note": "Mêmes indicateurs que le tableau de bord de l'application."}


register_tool(
    name="get_fleet_summary",
    description="Donne un résumé global du parc machines : répartition par état, nombre total de prédictions, dernières alertes, évolution des risques.",
    params_model=NoParams,
    allowed_roles=BOTH_ROLES,
)(_get_fleet_summary)


# ============================================================
# 6. explain_prediction
# ============================================================
_TRAIN_STATS_CACHE: Optional[pd.DataFrame] = None


def _train_stats() -> pd.DataFrame:
    """Moyenne/écart-type par feature sur le jeu d'entraînement, calculés une seule fois
    et mis en cache — utilisés pour situer une mesure par rapport à ce qui est 'normal'."""
    global _TRAIN_STATS_CACHE
    if _TRAIN_STATS_CACHE is None:
        csv_path = os.path.join(os.path.dirname(__file__), "..", "..", "ml", "notebooks", "data", "telemetry_synthetique.csv")
        df = pd.read_csv(csv_path)
        _TRAIN_STATS_CACHE = df[FEATURE_NAMES].agg(["mean", "std"])
    return _TRAIN_STATS_CACHE


def _explain_prediction(db: Session, current_user, params: MachineIdParams) -> dict:
    predictions = prediction_service.get_predictions(db, machine_id=params.machine_id)
    if not predictions:
        return {"error": f"Aucune prédiction pour la machine {params.machine_id}."}
    p = predictions[0]

    stats = _train_stats()
    importances = dict(zip(FEATURE_NAMES, model.feature_importances_))

    contributions = []
    for feat in FEATURE_NAMES:
        value = getattr(p, feat)
        mean, std = float(stats.loc["mean", feat]), float(stats.loc["std", feat]) or 1.0
        z_score = (value - mean) / std
        contributions.append({
            "feature": feat,
            "label": FEATURE_LABELS[feat],
            "valeur": value,
            "unite": FEATURE_UNITS[feat],
            "moyenne_observee": round(mean, 1),
            "ecart_type": round(z_score, 2),
            "poids_du_modele": round(float(importances[feat]), 3),
            "score_contribution": round(float(importances[feat]) * abs(z_score), 3),
        })
    contributions.sort(key=lambda c: c["score_contribution"], reverse=True)

    return {
        "machine_id": params.machine_id,
        "prediction": _prediction_to_dict(p),
        "contributions": contributions,
        "methode": (
            "Approximation basée sur l'importance globale des variables du modèle (feature_importances_ "
            "du Random Forest) pondérée par l'écart de chaque mesure à la moyenne observée à l'entraînement. "
            "Ce n'est PAS une valeur SHAP exacte par prédiction — à présenter comme une explication "
            "indicative, pas une preuve causale stricte."
        ),
    }


register_tool(
    name="explain_prediction",
    description=(
        "Explique la dernière prédiction d'une machine : quelles mesures capteurs ont le plus influencé "
        "le résultat, en combinant l'importance des variables du modèle et l'écart à la normale de chaque mesure."
    ),
    params_model=MachineIdParams,
    allowed_roles=BOTH_ROLES,
)(_explain_prediction)


# ============================================================
# 7. simulate_prediction
# ============================================================
class SimulateParams(BaseModel):
    machine_id: int = Field(..., description="Machine sur laquelle baser la simulation (utilise ses dernières mesures connues comme référence).")
    temperature: Optional[float] = Field(None, description="Valeur hypothétique de température (°C) à tester, sinon garde la dernière valeur connue.")
    vibration: Optional[float] = Field(None, description="Valeur hypothétique de vibration (mm/s) à tester.")
    pression: Optional[float] = Field(None, description="Valeur hypothétique de pression (bar) à tester.")
    heures_fonctionnement: Optional[float] = Field(None, description="Valeur hypothétique d'heures de fonctionnement (h) à tester.")
    regime_horaire: Optional[float] = Field(None, description="Valeur hypothétique de régime horaire (tr/min) à tester.")


def _simulate_prediction(db: Session, current_user, params: SimulateParams) -> dict:
    predictions = prediction_service.get_predictions(db, machine_id=params.machine_id)
    if not predictions:
        return {"error": f"Aucune mesure de référence disponible pour la machine {params.machine_id} — impossible de simuler."}
    base = predictions[0]

    features = {feat: getattr(base, feat) for feat in FEATURE_NAMES}
    overrides = {}
    for feat in FEATURE_NAMES:
        override_value = getattr(params, feat)
        if override_value is not None:
            features[feat] = override_value
            overrides[feat] = override_value

    result = predict(features)
    return {
        "simulation": True,
        "avertissement": "Ceci est une SIMULATION hypothétique, pas une prédiction réelle enregistrée en base.",
        "machine_id": params.machine_id,
        "valeurs_utilisees": features,
        "valeurs_modifiees": overrides,
        "resultat_simule": result,
    }


register_tool(
    name="simulate_prediction",
    description=(
        "Simule ce que donnerait le modèle si une ou plusieurs mesures capteurs d'une machine avaient des "
        "valeurs différentes (analyse 'what-if'). Ne crée AUCUNE prédiction réelle, ne modifie rien en base."
    ),
    params_model=SimulateParams,
    allowed_roles=BOTH_ROLES,
)(_simulate_prediction)

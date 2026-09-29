from sqlalchemy.orm import Session
from math import ceil

from sqlalchemy import extract, select
from models.prediction import Prediction
from models.machine import Machine
from schemas.prediction import PredictionCreate
from ml.predictor import predict
from services.notification_service import create_notification
from services.report_service import create_report_for_prediction
from services.task_service import create_auto_task_for_critical
from models.user import User, COMPTE_SIMULATEUR_EMAIL
from bigdata.kafka_producer import publish_event


async def create_prediction(db: Session, data: PredictionCreate, user_id: int, generer_rapport: bool = True):
    # generer_rapport=False pour les prédictions automatiques (simulateur) : pas de PDF.
    features = {
        "temperature": data.temperature,
        "vibration": data.vibration,
        "pression": data.pression,
        "heures_fonctionnement": data.heures_fonctionnement,
        "regime_horaire": data.regime_horaire,
    }

    result = predict(features)

    # État de la machine AVANT cette prédiction (sert à détecter un changement d'état)
    machine = db.query(Machine).filter(Machine.id == data.machine_id).first()
    ancien_etat = machine.etat if machine else None

    prediction = Prediction(
        machine_id=data.machine_id,
        user_id=user_id,
        temperature=data.temperature,
        vibration=data.vibration,
        pression=data.pression,
        heures_fonctionnement=data.heures_fonctionnement,
        regime_horaire=data.regime_horaire,
        etat=result["etat"],
        probabilite=result["probabilite"],
        recommandations=result["recommandations"],
        # True si cette prédiction change l'état de la machine (filtre "changements d'état")
        changement_etat=(ancien_etat is None or ancien_etat != result["etat"]),
    )
    db.add(prediction)
    db.commit()
    db.refresh(prediction)

    if machine:
        machine.etat = result["etat"]
        db.commit()

    if generer_rapport:
        create_report_for_prediction(db, prediction)

    # Passage en Critique : tâche d'intervention haute priorité, sauf si une tâche
    # automatique est déjà ouverte pour cette machine (même incident).
    tache = None
    if result["etat"] == "Critique" and ancien_etat != "Critique":
        tache = create_auto_task_for_critical(db, prediction, machine, user_id, result)

    # Une alerte par incident : on notifie seulement quand un nouvel incident est ouvert
    # (nouvelle tâche). Les allers-retours Bon/Critique pendant un incident en cours
    # ne génèrent ni notification ni email.
    if tache is not None:
        message = (
            f"⚠️ Alerte : machine {machine.nom if machine else data.machine_id} en état "
            f"'{result['etat']}' (probabilité {result['probabilite']}). "
            f"Tâche d'intervention #{tache.id} créée."
        )
        email_details = {
            "machine": machine.nom if machine else str(data.machine_id),
            "numero": machine.numero if machine else "N/A",
            "site": machine.site if machine else "N/A",
            "etat": result["etat"],
            "probabilite": result["probabilite"],
            "recommandations": result["recommandations"],
            "date": prediction.created_at.strftime("%d/%m/%Y à %H:%M"),
        }
        await create_notification(
            db, message, email_details=email_details,
            machine_id=data.machine_id, prediction_id=prediction.id, severity="critical",
        )
        # Notifie aussi l'utilisateur qui a lancé la prédiction, s'il n'est pas déjà admin
        user = db.query(User).filter(User.id == user_id).first()
        if user and user.role != "admin":
            await create_notification(
                db, message, user_id=user.id, email_details=email_details,
                machine_id=data.machine_id, prediction_id=prediction.id, severity="critical",
            )

    # --- Big Data : publication de l'événement sur Kafka (non bloquant) ---
    publish_event("predictions", {
        "machine_id": data.machine_id,
        "user_id": user_id,
        "temperature": data.temperature,
        "vibration": data.vibration,
        "pression": data.pression,
        "heures_fonctionnement": data.heures_fonctionnement,
        "regime_horaire": data.regime_horaire,
        "etat": result["etat"],
        "probabilite": result["probabilite"],
        "timestamp": prediction.created_at.isoformat(),
    })

    return prediction

def _filtrer(query, machine_id=None, etat=None, mois=None, annee=None):
    if machine_id:
        query = query.filter(Prediction.machine_id == machine_id)
    if etat:
        query = query.filter(Prediction.etat == etat)
    if mois:
        # extract() est portable (SQLite/MySQL/Postgres), contrairement à func.strftime
        # qui n'existe pas sur MySQL/MariaDB (utilisé en prod depuis la migration).
        query = query.filter(extract("month", Prediction.created_at) == int(mois))
    if annee:
        query = query.filter(extract("year", Prediction.created_at) == int(annee))
    return query


def get_predictions(db: Session, machine_id: int = None, etat: str = None, mois: str = None, annee: str = None):
    """Liste complète (utilisée par l'assistant IA). Pour l'interface, voir get_predictions_page."""
    query = _filtrer(db.query(Prediction), machine_id, etat, mois, annee)
    return query.order_by(Prediction.created_at.desc()).all()


SOURCES = ("toutes", "manuelles", "simulateur")


def get_predictions_page(
    db: Session,
    machine_id: int = None,
    etat: str = None,
    mois: str = None,
    annee: str = None,
    source: str = "toutes",
    changements_only: bool = False,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    """Historique paginé côté serveur, filtrable par source (manuelles / simulateur)
    et limité aux changements d'état si demandé."""
    query = _filtrer(db.query(Prediction), machine_id, etat, mois, annee)

    simulateur_ids = select(User.id).where(User.email == COMPTE_SIMULATEUR_EMAIL)
    if source == "manuelles":
        query = query.filter(Prediction.user_id.not_in(simulateur_ids))
    elif source == "simulateur":
        query = query.filter(Prediction.user_id.in_(simulateur_ids))
    if changements_only:
        query = query.filter(Prediction.changement_etat.is_(True))

    total = query.count()
    items = (
        query.order_by(Prediction.created_at.desc(), Prediction.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    ids_simulateur = {uid for (uid,) in db.execute(simulateur_ids).all()}
    for p in items:
        p.source = "simulateur" if p.user_id in ids_simulateur else "manuelle"

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": max(1, ceil(total / page_size)),
    }


def get_prediction_by_id(db: Session, prediction_id: int):
    return db.query(Prediction).filter(Prediction.id == prediction_id).first()

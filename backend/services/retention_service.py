"""Nettoyage périodique des données volumineuses dans MySQL.

- Prédictions du simulateur de plus de RETENTION_SIMULATEUR_JOURS jours : supprimées de
  MySQL. Elles restent archivées dans MinIO (bronze/silver) via Kafka + Spark, et leurs
  statistiques sont dans la couche Gold. Les prédictions manuelles ne sont jamais purgées.
  Une prédiction encore référencée (rapport, tâche, notification) est conservée.
- Notifications LUES de plus de RETENTION_NOTIFICATIONS_LUES_JOURS jours : supprimées.
  Les notifications non lues ne sont jamais supprimées.

Lancé toutes les heures par l'API (voir main.py).
"""
import logging
from datetime import datetime, timedelta

from sqlalchemy import exists, select
from sqlalchemy.orm import Session

from models.notification import Notification
from models.prediction import Prediction
from models.report import Report
from models.task import MaintenanceTask
from models.user import COMPTE_SIMULATEUR_EMAIL, User

# Logger d'uvicorn : visible dans les logs du conteneur backend sans config supplémentaire
logger = logging.getLogger("uvicorn.error")

RETENTION_SIMULATEUR_JOURS = 7
RETENTION_NOTIFICATIONS_LUES_JOURS = 30
TAILLE_LOT = 5000  # suppression par lots pour ne pas verrouiller la table longtemps


def purger_predictions_simulateur(db: Session, maintenant: datetime = None) -> int:
    maintenant = maintenant or datetime.utcnow()
    limite = maintenant - timedelta(days=RETENTION_SIMULATEUR_JOURS)
    simulateur_ids = select(User.id).where(User.email == COMPTE_SIMULATEUR_EMAIL)

    total = 0
    while True:
        ids = [
            pid for (pid,) in db.query(Prediction.id)
            .filter(
                Prediction.user_id.in_(simulateur_ids),
                Prediction.created_at < limite,
                ~exists().where(Report.prediction_id == Prediction.id),
                ~exists().where(MaintenanceTask.prediction_id == Prediction.id),
                ~exists().where(Notification.prediction_id == Prediction.id),
            )
            .limit(TAILLE_LOT)
            .all()
        ]
        if not ids:
            break
        db.query(Prediction).filter(Prediction.id.in_(ids)).delete(synchronize_session=False)
        db.commit()
        total += len(ids)
    return total


def purger_notifications_lues(db: Session, maintenant: datetime = None) -> int:
    maintenant = maintenant or datetime.utcnow()
    limite = maintenant - timedelta(days=RETENTION_NOTIFICATIONS_LUES_JOURS)
    nb = (
        db.query(Notification)
        .filter(Notification.lu == True, Notification.created_at < limite)  # noqa: E712
        .delete(synchronize_session=False)
    )
    db.commit()
    return nb


def purger_donnees_anciennes(db: Session, maintenant: datetime = None) -> dict:
    resultat = {
        "predictions_simulateur": purger_predictions_simulateur(db, maintenant),
        "notifications_lues": purger_notifications_lues(db, maintenant),
    }
    if any(resultat.values()):
        logger.info(f"Nettoyage : {resultat}")
    return resultat

from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime
from models.machine import Machine, EtatMachineEnum
from models.prediction import Prediction
from models.notification import Notification

def get_summary(db: Session):
    total_machines = db.query(Machine).count()
    bon = db.query(Machine).filter(Machine.etat == EtatMachineEnum.bon).count()
    surveillance = db.query(Machine).filter(Machine.etat == EtatMachineEnum.surveillance).count()
    critique = db.query(Machine).filter(Machine.etat == EtatMachineEnum.critique).count()
    total_predictions = db.query(Prediction).count()

    dernieres = db.query(Notification).order_by(Notification.created_at.desc()).limit(5).all()

    return {
        "total_machines": total_machines,
        "machines_bon_etat": bon,
        "machines_surveillance": surveillance,
        "machines_critique": critique,
        "total_predictions": total_predictions,
        "dernieres_alertes": [n.message for n in dernieres],
    }

def get_stats(db: Session):
    repartition = {}
    for etat in EtatMachineEnum:
        count = db.query(Machine).filter(Machine.etat == etat).count()
        repartition[etat.value] = count

    predictions = db.query(Prediction).all()
    historique = {}
    for p in predictions:
        mois = p.created_at.strftime("%Y-%m")
        historique[mois] = historique.get(mois, 0) + 1

    evolution = [
        {"date": p.created_at.strftime("%Y-%m-%d"), "probabilite": p.probabilite, "etat": p.etat}
        for p in sorted(predictions, key=lambda x: x.created_at)
    ]

    return {
        "repartition_etats": repartition,
        "historique_mensuel": historique,
        "evolution_risques": evolution,
    }
from sqlalchemy.orm import Session
from sqlalchemy import extract
from models.prediction import Prediction
from models.machine import Machine
from schemas.prediction import PredictionCreate
from ml.predictor import predict
from services.notification_service import create_notification
from services.report_service import create_report_for_prediction
from models.user import User


async def create_prediction(db: Session, data: PredictionCreate, user_id: int):
    features = {
        "temperature": data.temperature,
        "vibration": data.vibration,
        "pression": data.pression,
        "heures_fonctionnement": data.heures_fonctionnement,
        "regime_horaire": data.regime_horaire,
    }

    result = predict(features)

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
    )
    db.add(prediction)
    db.commit()
    db.refresh(prediction)

    machine = db.query(Machine).filter(Machine.id == data.machine_id).first()
    if machine:
        machine.etat = result["etat"]
        db.commit()

    create_report_for_prediction(db, prediction)

    if result["etat"] == "Critique":
     message = f"⚠️ Alerte : machine {machine.nom if machine else data.machine_id} en état '{result['etat']}' (probabilité {result['probabilite']})"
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

    return prediction

def get_predictions(db: Session, machine_id: int = None, etat: str = None, mois: str = None, annee: str = None):
    query = db.query(Prediction)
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
    return query.order_by(Prediction.created_at.desc()).all()

def get_prediction_by_id(db: Session, prediction_id: int):
    return db.query(Prediction).filter(Prediction.id == prediction_id).first()

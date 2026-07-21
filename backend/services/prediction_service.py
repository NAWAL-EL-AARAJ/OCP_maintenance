from sqlalchemy.orm import Session
from models.prediction import Prediction
from models.machine import Machine
from schemas.prediction import PredictionCreate
from ml.predictor import predict
from services.notification_service import create_notification
from config import settings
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

    if result["probabilite"] > settings.seuil_alerte:
     message = f"⚠️ Alerte : machine {machine.nom if machine else data.machine_id} en état '{result['etat']}' (probabilité {result['probabilite']})"
     await create_notification(db, message)
     # Notifie aussi l'utilisateur qui a lancé la prédiction, s'il n'est pas déjà admin
     user = db.query(User).filter(User.id == user_id).first()
     if user and user.role != "admin":
        await create_notification(db, message, user_id=user.id)

    return prediction

    # Met à jour l'état de la machine
    machine = db.query(Machine).filter(Machine.id == data.machine_id).first()
    if machine:
        machine.etat = result["etat"]
        db.commit()

    # Alerte si probabilité dépasse le seuil
    if result["probabilite"] > settings.seuil_alerte:
        message = f"⚠️ Alerte : machine {machine.nom if machine else data.machine_id} en état '{result['etat']}' (probabilité {result['probabilite']})"
        create_notification(db, message)

    return prediction

def get_predictions(db: Session, machine_id: int = None, etat: str = None):
    query = db.query(Prediction)
    if machine_id:
        query = query.filter(Prediction.machine_id == machine_id)
    if etat:
        query = query.filter(Prediction.etat == etat)
    return query.order_by(Prediction.created_at.desc()).all()

def get_prediction_by_id(db: Session, prediction_id: int):
    return db.query(Prediction).filter(Prediction.id == prediction_id).first()
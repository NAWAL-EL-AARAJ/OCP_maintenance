"""Le simulateur ne doit pas écraser l'état obtenu par une prédiction manuelle récente."""
from datetime import datetime, timedelta

from bigdata.simulator import PAUSE_APRES_PREDICTION_MANUELLE_MIN, machines_en_pause
from models.machine import EtatMachineEnum
from models.prediction import Prediction
from models.user import RoleEnum, User


def _prediction(db, machine_id, user_id, age_min):
    db.add(Prediction(
        machine_id=machine_id, user_id=user_id,
        temperature=60, vibration=1, pression=2.5, heures_fonctionnement=1000, regime_horaire=1500,
        etat=EtatMachineEnum.bon, probabilite=0.8,
        created_at=datetime.utcnow() - timedelta(minutes=age_min),
    ))
    db.commit()


def test_pause_seulement_apres_prediction_manuelle_recente(db_session, sample_machine, maintenance_user):
    simulateur = User(nom="Simulateur", email="simulateur@ocp.local", hashed_password="x", role=RoleEnum.admin)
    db_session.add(simulateur)
    db_session.commit()

    # Les mesures du simulateur lui-même ne déclenchent jamais de pause.
    _prediction(db_session, sample_machine.id, simulateur.id, age_min=0)
    assert machines_en_pause(db_session, simulateur.id) == set()

    # Une prédiction manuelle trop ancienne non plus.
    _prediction(db_session, sample_machine.id, maintenance_user.id, age_min=PAUSE_APRES_PREDICTION_MANUELLE_MIN + 1)
    assert machines_en_pause(db_session, simulateur.id) == set()

    # Une prédiction manuelle récente met la machine en pause.
    _prediction(db_session, sample_machine.id, maintenance_user.id, age_min=1)
    assert machines_en_pause(db_session, simulateur.id) == {sample_machine.id}

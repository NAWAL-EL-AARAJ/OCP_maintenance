"""Tâches de maintenance : lien avec la prédiction d'origine et création automatique
lors d'un passage en état Critique."""
import asyncio

import pytest

from models.machine import EtatMachineEnum, Machine
from models.task import MaintenanceTask, PrioriteEnum, StatutTacheEnum
from schemas.prediction import PredictionCreate
from services import prediction_service
from services.task_service import create_auto_task_for_critical

RESULT_CRITIQUE = {"etat": "Critique", "probabilite": 0.69, "recommandations": "Intervention urgente requise."}


def _auto_tasks(db, machine_id):
    return db.query(MaintenanceTask).filter_by(machine_id=machine_id, auto=True).all()


def test_auto_task_creee_haute_priorite_et_liee(db_session, sample_prediction, sample_machine, maintenance_user):
    task = create_auto_task_for_critical(db_session, sample_prediction, sample_machine, maintenance_user.id, RESULT_CRITIQUE)

    assert task is not None
    assert task.auto is True
    assert task.prediction_id == sample_prediction.id
    assert task.priorite == PrioriteEnum.haute
    assert task.statut == StatutTacheEnum.a_faire
    assert task.due_date is not None
    assert "Critique" in task.description and "Intervention urgente requise." in task.description


def test_auto_task_pas_de_doublon_tant_que_ouverte(db_session, sample_prediction, sample_machine, maintenance_user):
    premiere = create_auto_task_for_critical(db_session, sample_prediction, sample_machine, maintenance_user.id, RESULT_CRITIQUE)
    assert create_auto_task_for_critical(db_session, sample_prediction, sample_machine, maintenance_user.id, RESULT_CRITIQUE) is None

    # Une fois la tâche terminée, un nouveau passage en Critique recrée une tâche.
    premiere.statut = StatutTacheEnum.terminee
    db_session.commit()
    assert create_auto_task_for_critical(db_session, sample_prediction, sample_machine, maintenance_user.id, RESULT_CRITIQUE) is not None
    assert len(_auto_tasks(db_session, sample_machine.id)) == 2


def test_tache_manuelle_ne_bloque_pas_la_tache_auto(db_session, sample_prediction, sample_machine, maintenance_user):
    db_session.add(MaintenanceTask(
        machine_id=sample_machine.id, created_by_id=maintenance_user.id,
        description="Graissage", priorite=PrioriteEnum.normale,
    ))
    db_session.commit()
    assert create_auto_task_for_critical(db_session, sample_prediction, sample_machine, maintenance_user.id, RESULT_CRITIQUE) is not None


@pytest.fixture()
def prediction_critique_mockee(monkeypatch):
    """create_prediction sans ML, sans email ni Kafka : le modèle renvoie toujours Critique."""
    async def _noop(*args, **kwargs):
        return None

    monkeypatch.setattr(prediction_service, "predict", lambda features: dict(RESULT_CRITIQUE))
    monkeypatch.setattr(prediction_service, "create_notification", _noop)
    monkeypatch.setattr(prediction_service, "publish_event", lambda *a, **k: None)


def _mesure(machine_id):
    return PredictionCreate(
        machine_id=machine_id, temperature=90.0, vibration=5.5, pression=1.4,
        heures_fonctionnement=3000, regime_horaire=1500,
    )


def test_passage_en_critique_cree_une_seule_tache(db_session, sample_machine, maintenance_user, prediction_critique_mockee):
    sample_machine.etat = EtatMachineEnum.bon
    db_session.commit()

    p1 = asyncio.run(prediction_service.create_prediction(
        db_session, _mesure(sample_machine.id), maintenance_user.id, generer_rapport=False))
    # Deuxième mesure Critique d'affilée : pas une transition, donc pas de nouvelle tâche.
    asyncio.run(prediction_service.create_prediction(
        db_session, _mesure(sample_machine.id), maintenance_user.id, generer_rapport=False))

    taches = _auto_tasks(db_session, sample_machine.id)
    assert len(taches) == 1
    assert taches[0].prediction_id == p1.id


def test_api_creation_tache_liee_a_une_prediction(app_client, maintenance_user, auth_headers, sample_prediction, sample_machine):
    r = app_client.post("/tasks/", headers=auth_headers(maintenance_user), json={
        "machine_id": sample_machine.id, "description": "Contrôle roulements",
        "priorite": "haute", "prediction_id": sample_prediction.id,
    })
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["prediction_id"] == sample_prediction.id
    assert body["prediction_etat"] == "Critique"
    assert body["auto"] is False


def test_api_refuse_prediction_d_une_autre_machine(app_client, db_session, maintenance_user, auth_headers, sample_prediction):
    autre = Machine(nom="Autre", type="chargeuse", numero="CH-2", site="Khouribga",
                    date_installation=sample_prediction.created_at, etat=EtatMachineEnum.bon)
    db_session.add(autre)
    db_session.commit()
    r = app_client.post("/tasks/", headers=auth_headers(maintenance_user), json={
        "machine_id": autre.id, "description": "x", "prediction_id": sample_prediction.id,
    })
    assert r.status_code == 400
    assert "machine" in r.json()["detail"]


def test_api_refuse_prediction_inexistante(app_client, maintenance_user, auth_headers, sample_machine):
    r = app_client.post("/tasks/", headers=auth_headers(maintenance_user), json={
        "machine_id": sample_machine.id, "description": "x", "prediction_id": 999999,
    })
    assert r.status_code == 400

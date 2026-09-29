"""Historique paginé, notifications paginées, alerte par incident et nettoyage périodique."""
import asyncio
from datetime import datetime, timedelta

import pytest

from models.machine import EtatMachineEnum
from models.notification import Notification
from models.prediction import Prediction
from models.task import MaintenanceTask, StatutTacheEnum
from models.user import COMPTE_SIMULATEUR_EMAIL, RoleEnum, User
from schemas.prediction import PredictionCreate
from services import notification_service, prediction_service
from services.retention_service import (
    RETENTION_NOTIFICATIONS_LUES_JOURS, RETENTION_SIMULATEUR_JOURS, purger_donnees_anciennes,
)


@pytest.fixture()
def simulateur(db_session):
    user = User(nom="Simulateur", email=COMPTE_SIMULATEUR_EMAIL, hashed_password="x", role=RoleEnum.admin)
    db_session.add(user)
    db_session.commit()
    return user


def _pred(db, machine_id, user_id, etat=EtatMachineEnum.bon, changement=False, age=timedelta(0)):
    p = Prediction(
        machine_id=machine_id, user_id=user_id,
        temperature=60, vibration=1, pression=2.5, heures_fonctionnement=1000, regime_horaire=1500,
        etat=etat, probabilite=0.8, changement_etat=changement,
        created_at=datetime.utcnow() - age,
    )
    db.add(p)
    db.commit()
    return p


# ---------- Historique paginé ----------

def test_historique_pagine_filtre_source_et_changements(
    app_client, db_session, auth_headers, maintenance_user, simulateur, sample_machine
):
    for i in range(7):
        _pred(db_session, sample_machine.id, simulateur.id, changement=(i == 0), age=timedelta(minutes=10 + i))
    manuelle = _pred(db_session, sample_machine.id, maintenance_user.id, EtatMachineEnum.critique, changement=True)
    h = auth_headers(maintenance_user)

    r = app_client.get("/predictions/page?page_size=3", headers=h).json()
    assert (r["total"], r["pages"], len(r["items"])) == (8, 3, 3)
    assert r["items"][0]["id"] == manuelle.id  # la plus récente d'abord
    assert r["items"][0]["source"] == "manuelle"
    assert r["items"][1]["source"] == "simulateur"

    r = app_client.get("/predictions/page?page=3&page_size=3", headers=h).json()
    assert len(r["items"]) == 2

    r = app_client.get("/predictions/page?source=manuelles", headers=h).json()
    assert [p["id"] for p in r["items"]] == [manuelle.id]

    r = app_client.get("/predictions/page?source=simulateur", headers=h).json()
    assert r["total"] == 7

    r = app_client.get("/predictions/page?changements_only=true", headers=h).json()
    assert r["total"] == 2
    assert all(p["changement_etat"] for p in r["items"])


def test_historique_rejette_parametres_invalides(app_client, auth_headers, maintenance_user):
    h = auth_headers(maintenance_user)
    assert app_client.get("/predictions/page?source=nimporte", headers=h).status_code == 422
    assert app_client.get("/predictions/page?page_size=1000", headers=h).status_code == 422
    assert app_client.get("/predictions/page?page=0", headers=h).status_code == 422


# ---------- Changement d'état enregistré à la création ----------

@pytest.fixture()
def predict_mocke(monkeypatch):
    """create_prediction sans ML, email ni Kafka ; le résultat se règle via la liste."""
    sequence = []
    envoyes = []

    async def _faux_envoi(destinataire, *a, **k):
        envoyes.append(destinataire)

    def _predict(features):
        etat = sequence.pop(0)
        return {"etat": etat, "probabilite": 0.7, "recommandations": "Reco."}

    monkeypatch.setattr(prediction_service, "predict", _predict)
    monkeypatch.setattr(prediction_service, "publish_event", lambda *a, **k: None)
    monkeypatch.setattr(notification_service, "send_alert_email", _faux_envoi)
    return sequence, envoyes


def _mesure(machine_id):
    return PredictionCreate(machine_id=machine_id, temperature=80, vibration=4, pression=2,
                            heures_fonctionnement=1000, regime_horaire=1500)


def _lancer(db, machine_id, user_id):
    return asyncio.run(prediction_service.create_prediction(db, _mesure(machine_id), user_id, generer_rapport=False))


def test_changement_etat_enregistre(db_session, sample_machine, admin_user, predict_mocke):
    sequence, _ = predict_mocke
    sample_machine.etat = EtatMachineEnum.bon
    db_session.commit()

    sequence.extend(["Bon état", "Surveillance", "Surveillance", "Bon état"])
    resultats = [_lancer(db_session, sample_machine.id, admin_user.id).changement_etat for _ in range(4)]
    assert resultats == [False, True, False, True]


# ---------- Une alerte par incident ----------

def test_une_seule_alerte_par_incident(db_session, sample_machine, admin_user, predict_mocke):
    sequence, envoyes = predict_mocke
    sample_machine.etat = EtatMachineEnum.bon
    db_session.commit()

    # Bon -> Critique -> Bon -> Critique : deux transitions, mais un seul incident ouvert
    sequence.extend(["Critique", "Bon état", "Critique"])
    for _ in range(3):
        _lancer(db_session, sample_machine.id, admin_user.id)

    assert db_session.query(Notification).count() == 1
    assert envoyes == [admin_user.email]
    assert "Tâche d'intervention #" in db_session.query(Notification).one().message

    # L'incident est clos : le prochain passage en Critique ouvre un nouvel incident et alerte.
    tache = db_session.query(MaintenanceTask).one()
    tache.statut = StatutTacheEnum.terminee
    db_session.commit()
    sequence.extend(["Bon état", "Critique"])
    _lancer(db_session, sample_machine.id, admin_user.id)
    _lancer(db_session, sample_machine.id, admin_user.id)
    assert db_session.query(Notification).count() == 2


# ---------- Notifications paginées ----------

def _notif(db, user_id, lu=False, age=timedelta(0)):
    db.add(Notification(user_id=user_id, message="Alerte", lu=lu, created_at=datetime.utcnow() - age))
    db.commit()


def test_notifications_non_lues_par_defaut_et_tout_marquer(app_client, db_session, auth_headers, maintenance_user, admin_user):
    for i in range(3):
        _notif(db_session, maintenance_user.id, lu=False, age=timedelta(minutes=i))
    _notif(db_session, maintenance_user.id, lu=True)
    _notif(db_session, admin_user.id, lu=False)  # autre utilisateur : invisible
    h = auth_headers(maintenance_user)

    r = app_client.get("/notifications/page", headers=h).json()
    assert (r["total"], r["non_lues"]) == (3, 3)
    assert all(not n["lu"] for n in r["items"])

    r = app_client.get("/notifications/page?statut=toutes&page_size=2", headers=h).json()
    assert (r["total"], r["pages"], len(r["items"])) == (4, 2, 2)

    assert app_client.get("/notifications/unread-count", headers=h).json() == {"non_lues": 3}
    assert app_client.put("/notifications/read-all", headers=h).json() == {"non_lues": 0}
    assert app_client.get("/notifications/unread-count", headers=h).json() == {"non_lues": 0}
    # les notifications de l'admin ne sont pas touchées
    assert notification_service.count_unread(db_session, admin_user.id) == 1


# ---------- Nettoyage périodique ----------

def test_nettoyage_garde_manuelles_referencees_et_recentes(db_session, sample_machine, maintenance_user, simulateur):
    vieux = timedelta(days=RETENTION_SIMULATEUR_JOURS + 1)
    a_purger = _pred(db_session, sample_machine.id, simulateur.id, age=vieux)
    recente = _pred(db_session, sample_machine.id, simulateur.id, age=timedelta(days=1))
    manuelle = _pred(db_session, sample_machine.id, maintenance_user.id, age=vieux)
    referencee = _pred(db_session, sample_machine.id, simulateur.id, age=vieux)
    db_session.add(Notification(user_id=maintenance_user.id, message="x", prediction_id=referencee.id))
    db_session.commit()

    vieille_lue = timedelta(days=RETENTION_NOTIFICATIONS_LUES_JOURS + 1)
    _notif(db_session, maintenance_user.id, lu=True, age=vieille_lue)
    _notif(db_session, maintenance_user.id, lu=False, age=vieille_lue)  # non lue : gardée

    id_purge, ids_gardes = a_purger.id, {recente.id, manuelle.id, referencee.id}
    resultat = purger_donnees_anciennes(db_session)

    assert resultat == {"predictions_simulateur": 1, "notifications_lues": 1}
    restantes = {p.id for p in db_session.query(Prediction).all()}
    assert id_purge not in restantes
    assert ids_gardes <= restantes

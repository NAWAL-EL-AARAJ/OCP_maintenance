"""Le compte système du simulateur ne reçoit ni notification ni email."""
import asyncio

import pytest

from models.notification import Notification
from models.user import COMPTE_SIMULATEUR_EMAIL, RoleEnum, User
from services import notification_service


@pytest.fixture()
def emails_envoyes(monkeypatch):
    envoyes = []

    async def _faux_envoi(destinataire, *args, **kwargs):
        envoyes.append(destinataire)

    monkeypatch.setattr(notification_service, "send_alert_email", _faux_envoi)
    return envoyes


@pytest.fixture()
def simulateur(db_session):
    user = User(nom="Simulateur", email=COMPTE_SIMULATEUR_EMAIL, hashed_password="x", role=RoleEnum.admin)
    db_session.add(user)
    db_session.commit()
    return user


def test_alerte_admins_exclut_le_simulateur(db_session, admin_user, simulateur, emails_envoyes):
    asyncio.run(notification_service.create_notification(db_session, "Alerte", severity="critical"))

    assert emails_envoyes == [admin_user.email]
    destinataires = {n.user_id for n in db_session.query(Notification).all()}
    assert destinataires == {admin_user.id}


def test_notification_directe_au_simulateur_ignoree(db_session, simulateur, emails_envoyes):
    asyncio.run(notification_service.create_notification(db_session, "Alerte", user_id=simulateur.id))

    assert emails_envoyes == []
    assert db_session.query(Notification).count() == 0

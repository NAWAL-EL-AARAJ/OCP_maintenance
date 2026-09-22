"""Fixtures partagées : base SQLite en mémoire (isolée de la vraie base MySQL),
utilisateurs de test (un admin, un agent maintenance) et client HTTP authentifié."""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # backend/

from datetime import datetime
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from fastapi.testclient import TestClient

from database import Base, get_db
import models  # noqa: F401  (enregistre toutes les tables sur Base.metadata)
from models.user import User, RoleEnum
from models.machine import Machine, EtatMachineEnum
from models.prediction import Prediction
from auth.hashing import hash_password
from auth.jwt_handler import create_access_token

TEST_DB_URL = "sqlite:///:memory:"


@pytest.fixture(autouse=True)
def _reset_rate_limiter():
    from chatbot.rate_limiter import reset_rate_limits
    reset_rate_limits()
    yield
    reset_rate_limits()


@pytest.fixture()
def db_session():
    engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def app_client(db_session):
    import main as main_module

    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    main_module.app.dependency_overrides[get_db] = override_get_db
    client = TestClient(main_module.app)
    yield client
    main_module.app.dependency_overrides.clear()


@pytest.fixture()
def admin_user(db_session):
    user = User(nom="Admin Test", email="admin.test@ocp.com", hashed_password=hash_password("x"), role=RoleEnum.admin)
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def maintenance_user(db_session):
    user = User(nom="Agent Test", email="agent.test@ocp.com", hashed_password=hash_password("x"), role=RoleEnum.maintenance)
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def auth_headers():
    def _make(user: User):
        token = create_access_token({"sub": user.email, "role": user.role.value})
        return {"Authorization": f"Bearer {token}"}
    return _make


@pytest.fixture()
def sample_machine(db_session):
    machine = Machine(
        nom="Dragline Test", type="dragline", numero="DL-TEST", site="Khouribga",
        date_installation=datetime(2020, 1, 1), etat=EtatMachineEnum.critique,
    )
    db_session.add(machine)
    db_session.commit()
    db_session.refresh(machine)
    return machine


@pytest.fixture()
def sample_prediction(db_session, sample_machine, maintenance_user):
    pred = Prediction(
        machine_id=sample_machine.id, user_id=maintenance_user.id,
        temperature=90.0, vibration=6.5, pression=15.0,
        heures_fonctionnement=5000.0, regime_horaire=1800.0,
        etat=EtatMachineEnum.critique, probabilite=0.42,
        recommandations="Intervention urgente requise.",
    )
    db_session.add(pred)
    db_session.commit()
    db_session.refresh(pred)
    return pred

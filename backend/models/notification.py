from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from datetime import datetime
from sqlalchemy.orm import relationship
from database import Base
import enum


class SeverityEnum(str, enum.Enum):
    info = "info"
    warning = "warning"
    critical = "critical"


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    message = Column(String(500), nullable=False)
    lu = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Ajoutés pour l'assistant IA (Phase 1) : permettent de filtrer/lier une alerte
    # à une machine et une prédiction précises, et de la classer par sévérité.
    # Nullable car les 46 notifications historiques n'ont pas ces infos
    # (rattrapées séparément par la migration Alembic, cf. alembic/versions/).
    machine_id = Column(Integer, ForeignKey("machines.id", name="fk_notifications_machine_id"), nullable=True)
    prediction_id = Column(Integer, ForeignKey("predictions.id", name="fk_notifications_prediction_id"), nullable=True)
    severity = Column(String(20), nullable=True)  # SeverityEnum.value ; nullable pour l'historique

    user = relationship("User", back_populates="notifications")
    machine = relationship("Machine")
    prediction = relationship("Prediction")

from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Enum, Date, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base
import enum


class PrioriteEnum(str, enum.Enum):
    basse = "basse"
    normale = "normale"
    haute = "haute"


class StatutTacheEnum(str, enum.Enum):
    a_faire = "à faire"
    en_cours = "en cours"
    terminee = "terminée"


class MaintenanceTask(Base):
    __tablename__ = "maintenance_tasks"

    id = Column(Integer, primary_key=True, index=True)
    machine_id = Column(Integer, ForeignKey("machines.id"), nullable=False)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    # Prédiction à l'origine de la tâche (création automatique ou bouton "Créer une tâche").
    prediction_id = Column(Integer, ForeignKey("predictions.id"), nullable=True, index=True)
    # True si la tâche a été créée automatiquement lors d'un passage en Critique.
    auto = Column(Boolean, nullable=False, default=False, server_default="0")
    description = Column(Text, nullable=False)
    priorite = Column(Enum(PrioriteEnum), nullable=False, default=PrioriteEnum.normale)
    statut = Column(Enum(StatutTacheEnum), nullable=False, default=StatutTacheEnum.a_faire)
    due_date = Column(Date, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    machine = relationship("Machine")
    created_by = relationship("User")

from sqlalchemy import Column, Integer, Float, Text, DateTime, ForeignKey, Enum, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base
from models.machine import EtatMachineEnum

class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    machine_id = Column(Integer, ForeignKey("machines.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # inputs capteurs
    temperature = Column(Float, nullable=False)
    vibration = Column(Float, nullable=False)
    pression = Column(Float, nullable=False)
    heures_fonctionnement = Column(Float, nullable=False)
    regime_horaire = Column(Float, nullable=False)

    # outputs modèle
    etat = Column(Enum(EtatMachineEnum), nullable=False)
    probabilite = Column(Float, nullable=False)
    recommandations = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    # True si cette prédiction a changé l'état de la machine (ou si c'est sa première).
    changement_etat = Column(Boolean, nullable=False, default=True, server_default="1", index=True)

    machine = relationship("Machine", back_populates="predictions")
    user = relationship("User", back_populates="predictions")
    report = relationship("Report", back_populates="prediction", uselist=False)
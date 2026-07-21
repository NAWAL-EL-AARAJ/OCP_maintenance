from sqlalchemy import Column, Integer, Float, String, DateTime, ForeignKey, Enum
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
    recommandations = Column(String, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)

    machine = relationship("Machine", back_populates="predictions")
    user = relationship("User", back_populates="predictions")
    report = relationship("Report", back_populates="prediction", uselist=False)
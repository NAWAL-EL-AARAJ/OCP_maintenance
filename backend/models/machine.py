from sqlalchemy import Column, Integer, String, DateTime, Enum
from sqlalchemy.orm import relationship
import enum
from database import Base

class EtatMachineEnum(str, enum.Enum):
    bon = "Bon état"
    surveillance = "Surveillance"
    critique = "Critique"

class Machine(Base):
    __tablename__ = "machines"

    id = Column(Integer, primary_key=True, index=True)
    nom = Column(String(150), nullable=False)
    type = Column(String(100), nullable=False)          # dragline, bulldozer, chargeuse...
    numero = Column(String(50), unique=True, nullable=False)
    site = Column(String(150), nullable=False)
    date_installation = Column(DateTime, nullable=False)
    etat = Column(Enum(EtatMachineEnum), default=EtatMachineEnum.bon)

    predictions = relationship("Prediction", back_populates="machine")
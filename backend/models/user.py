from sqlalchemy import Column, Integer, String, DateTime, Enum
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from database import Base

# Compte système utilisé par le simulateur IoT : personne ne s'y connecte, il ne reçoit
# ni notification ni email (et son domaine .local n'est pas une adresse email valide).
COMPTE_SIMULATEUR_EMAIL = "simulateur@ocp.local"

class RoleEnum(str, enum.Enum):
    admin = "admin"
    maintenance = "maintenance"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    nom = Column(String(150), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(Enum(RoleEnum), nullable=False, default=RoleEnum.maintenance)
    photo = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    predictions = relationship("Prediction", back_populates="user")
    notifications = relationship("Notification", back_populates="user")
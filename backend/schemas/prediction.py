from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from models.machine import EtatMachineEnum

class PredictionCreate(BaseModel):
    machine_id: int
    temperature: float
    vibration: float
    pression: float
    heures_fonctionnement: float
    regime_horaire: float

class PredictionOut(BaseModel):
    id: int
    machine_id: int
    user_id: int
    temperature: float
    vibration: float
    pression: float
    heures_fonctionnement: float
    regime_horaire: float
    etat: EtatMachineEnum
    probabilite: float
    recommandations: Optional[str] = None
    created_at: datetime
    report_id: Optional[int] = None

    class Config:
        from_attributes = True
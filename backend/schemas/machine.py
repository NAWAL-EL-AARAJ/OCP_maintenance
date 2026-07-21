from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from models.machine import EtatMachineEnum

class MachineBase(BaseModel):
    nom: str
    type: str
    numero: str
    site: str
    date_installation: datetime
    etat: Optional[EtatMachineEnum] = EtatMachineEnum.bon

class MachineCreate(MachineBase):
    pass

class MachineUpdate(BaseModel):
    nom: Optional[str] = None
    type: Optional[str] = None
    numero: Optional[str] = None
    site: Optional[str] = None
    date_installation: Optional[datetime] = None
    etat: Optional[EtatMachineEnum] = None

class MachineOut(MachineBase):
    id: int

    class Config:
        from_attributes = True
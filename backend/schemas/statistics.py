from pydantic import BaseModel
from typing import List


class SiteStat(BaseModel):
    site: str
    total_machines: int
    total_predictions: int
    taux_critique: float


class TypeStat(BaseModel):
    type: str
    total_machines: int


class UserActivity(BaseModel):
    nom: str
    total_predictions: int
    total_reports: int


class MachineRisque(BaseModel):
    nom: str
    numero: str
    site: str
    etat: str
    probabilite_moyenne: float
    total_predictions: int


class StatisticsOut(BaseModel):
    par_site: List[SiteStat]
    par_type: List[TypeStat]
    activite_utilisateurs: List[UserActivity]
    machines_a_risque: List[MachineRisque]

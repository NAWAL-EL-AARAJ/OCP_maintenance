from pydantic import BaseModel
from typing import List, Dict

class DashboardSummary(BaseModel):
    total_machines: int
    machines_bon_etat: int
    machines_surveillance: int
    machines_critique: int
    total_predictions: int
    dernieres_alertes: List[str]

class DashboardStats(BaseModel):
    repartition_etats: Dict[str, int]
    historique_mensuel: Dict[str, int]
    evolution_risques: List[Dict]
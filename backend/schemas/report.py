from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class ReportOut(BaseModel):
    id: int
    prediction_id: int
    fichier_path: str
    nom: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class ReportUpdate(BaseModel):
    nom: str
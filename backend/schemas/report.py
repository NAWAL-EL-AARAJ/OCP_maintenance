from pydantic import BaseModel
from datetime import datetime

class ReportOut(BaseModel):
    id: int
    prediction_id: int
    fichier_path: str
    created_at: datetime

    class Config:
        from_attributes = True
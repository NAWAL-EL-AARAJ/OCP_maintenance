from pydantic import BaseModel
from datetime import datetime

class NotificationOut(BaseModel):
    id: int
    user_id: int
    message: str
    lu: bool
    created_at: datetime

    class Config:
        from_attributes = True
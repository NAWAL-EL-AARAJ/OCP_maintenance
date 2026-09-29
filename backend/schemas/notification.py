from pydantic import BaseModel
from datetime import datetime
from typing import List, Optional

class NotificationOut(BaseModel):
    id: int
    user_id: int
    message: str
    lu: bool
    created_at: datetime
    machine_id: Optional[int] = None
    prediction_id: Optional[int] = None
    severity: Optional[str] = None

    class Config:
        from_attributes = True



class NotificationPage(BaseModel):
    items: List[NotificationOut]
    total: int
    page: int
    page_size: int
    pages: int
    non_lues: int


class UnreadCount(BaseModel):
    non_lues: int

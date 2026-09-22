from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List, Literal


class PageContext(BaseModel):
    machine_id: Optional[int] = None


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)
    conversation_id: Optional[int] = None
    page_context: Optional[PageContext] = None


class ConversationOut(BaseModel):
    id: int
    title: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class MessageOut(BaseModel):
    id: int
    role: str
    content: Optional[str] = None
    tool_calls: Optional[list] = None
    feedback: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ConversationDetailOut(ConversationOut):
    messages: List[MessageOut] = []


class FeedbackRequest(BaseModel):
    feedback: Literal["up", "down"]

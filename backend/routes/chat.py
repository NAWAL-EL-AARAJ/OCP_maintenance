from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from schemas.chat import ChatRequest, ConversationOut, ConversationDetailOut, FeedbackRequest
from services import chat_service
from models.chat import ChatConversation, ChatMessage
from auth.dependencies import require_role
from models.user import User
from chatbot.rate_limiter import check_rate_limit

router = APIRouter(prefix="/api/chat", tags=["Assistant Maintenance"])


@router.post("")
async def chat(
    req: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"])),
):
    allowed, retry_after = check_rate_limit(current_user.id)
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Trop de requêtes à l'assistant, réessaie dans {retry_after}s.",
            headers={"Retry-After": str(retry_after)},
        )

    return StreamingResponse(
        chat_service.stream_chat(db, current_user, req),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.get("/conversations", response_model=List[ConversationOut])
def list_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"])),
):
    return (
        db.query(ChatConversation)
        .filter(ChatConversation.user_id == current_user.id)
        .order_by(ChatConversation.updated_at.desc())
        .all()
    )


@router.get("/conversations/{conversation_id}", response_model=ConversationDetailOut)
def get_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"])),
):
    conv = (
        db.query(ChatConversation)
        .filter(ChatConversation.id == conversation_id, ChatConversation.user_id == current_user.id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation non trouvée")
    return conv


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"])),
):
    conv = (
        db.query(ChatConversation)
        .filter(ChatConversation.id == conversation_id, ChatConversation.user_id == current_user.id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation non trouvée")
    db.delete(conv)  # cascade sur chat_messages (cf. relationship cascade="all, delete-orphan")
    db.commit()
    return None


@router.post("/messages/{message_id}/feedback", status_code=status.HTTP_204_NO_CONTENT)
def give_feedback(
    message_id: int,
    data: FeedbackRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"])),
):
    message = (
        db.query(ChatMessage)
        .join(ChatConversation, ChatMessage.conversation_id == ChatConversation.id)
        .filter(ChatMessage.id == message_id, ChatConversation.user_id == current_user.id, ChatMessage.role == "assistant")
        .first()
    )
    if not message:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message non trouvé")
    message.feedback = data.feedback
    db.commit()
    return None

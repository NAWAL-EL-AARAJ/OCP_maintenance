from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Literal

from database import get_db
from schemas.notification import NotificationOut, NotificationPage, UnreadCount
from services import notification_service
from auth.dependencies import require_role
from models.user import User

router = APIRouter(prefix="/notifications", tags=["Notifications"])

@router.get("/", response_model=List[NotificationOut])
def list_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"]))
):
    return notification_service.get_notifications_for_user(db, current_user.id)

@router.get("/page", response_model=NotificationPage)
def list_notifications_page(
    statut: Literal["non_lues", "toutes"] = "non_lues",
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"]))
):
    return notification_service.get_notifications_page(db, current_user.id, statut, page, page_size)


@router.get("/unread-count", response_model=UnreadCount)
def unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"]))
):
    """Endpoint léger interrogé périodiquement par le badge du menu."""
    return {"non_lues": notification_service.count_unread(db, current_user.id)}


@router.put("/read-all", response_model=UnreadCount)
def mark_all_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"]))
):
    notification_service.mark_all_as_read(db, current_user.id)
    return {"non_lues": 0}


@router.put("/{notification_id}/read", response_model=NotificationOut)
def mark_notification_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"]))
):
    notif = notification_service.mark_as_read(db, notification_id, current_user.id)
    if not notif:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification non trouvée")
    return notif
from math import ceil

from sqlalchemy import func
from sqlalchemy.orm import Session
from models.notification import Notification
from models.user import User, RoleEnum, COMPTE_SIMULATEUR_EMAIL
from emails.email_sender import send_alert_email


async def create_notification(
    db: Session,
    message: str,
    user_id: int = None,
    email_details: dict = None,
    machine_id: int = None,
    prediction_id: int = None,
    severity: str = None,
):
    """Si user_id est None, notifie tous les admins (base + email).
    Le compte système du simulateur est toujours exclu."""
    if user_id:
      destinataire = db.query(User).filter(User.id == user_id).first()
      if destinataire and destinataire.email == COMPTE_SIMULATEUR_EMAIL:
        return
      notif = Notification(user_id=user_id, message=message, machine_id=machine_id, prediction_id=prediction_id, severity=severity)
      db.add(notif)
      db.commit()
      user = db.query(User).filter(User.id == user_id).first()
      if user:
        try:
            await send_alert_email(user.email, "⚠️ Alerte Maintenance Prédictive", message, email_details)
        except Exception as e:
            print(f"Erreur envoi email à {user.email}: {e}")
    else:
        admins = (
            db.query(User)
            .filter(User.role == RoleEnum.admin, User.email != COMPTE_SIMULATEUR_EMAIL)
            .all()
        )
        for admin in admins:
            db.add(Notification(user_id=admin.id, message=message, machine_id=machine_id, prediction_id=prediction_id, severity=severity))
        db.commit()
        for admin in admins:
            try:
                await send_alert_email(admin.email, "⚠️ Alerte Maintenance Prédictive", message, email_details)
            except Exception as e:
                print(f"Erreur envoi email à {admin.email}: {e}")

def get_notifications_for_user(db: Session, user_id: int):
    return db.query(Notification).filter(Notification.user_id == user_id).order_by(Notification.created_at.desc()).all()

def get_alerts_for_user(db: Session, user_id: int, severity: str = None, unread_only: bool = False):
    """Utilisé par l'outil get_active_alerts de l'assistant IA."""
    query = db.query(Notification).filter(Notification.user_id == user_id)
    if severity:
        query = query.filter(Notification.severity == severity)
    if unread_only:
        query = query.filter(Notification.lu == False)  # noqa: E712
    return query.order_by(Notification.created_at.desc()).all()

def get_notifications_page(db: Session, user_id: int, statut: str = "non_lues", page: int = 1, page_size: int = 20) -> dict:
    """Notifications paginées. statut : "non_lues" (défaut) ou "toutes"."""
    query = db.query(Notification).filter(Notification.user_id == user_id)
    if statut == "non_lues":
        query = query.filter(Notification.lu == False)  # noqa: E712
    total = query.count()
    items = (
        query.order_by(Notification.created_at.desc(), Notification.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": max(1, ceil(total / page_size)),
        "non_lues": count_unread(db, user_id),
    }


def count_unread(db: Session, user_id: int) -> int:
    return (
        db.query(func.count(Notification.id))
        .filter(Notification.user_id == user_id, Notification.lu == False)  # noqa: E712
        .scalar()
    )


def mark_all_as_read(db: Session, user_id: int) -> int:
    """Marque toutes les notifications non lues de l'utilisateur comme lues. Retourne leur nombre."""
    nb = (
        db.query(Notification)
        .filter(Notification.user_id == user_id, Notification.lu == False)  # noqa: E712
        .update({Notification.lu: True}, synchronize_session=False)
    )
    db.commit()
    return nb


def mark_as_read(db: Session, notification_id: int, user_id: int):
    notif = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == user_id
    ).first()
    if not notif:
        return None
    notif.lu = True
    db.commit()
    db.refresh(notif)
    return notif

from sqlalchemy.orm import Session
from models.notification import Notification
from models.user import User, RoleEnum
from emails.email_sender import send_alert_email

async def create_notification(db: Session, message: str, user_id: int = None, email_details: dict = None):
    """Si user_id est None, notifie tous les admins (base + email)."""
    if user_id:
      notif = Notification(user_id=user_id, message=message)
      db.add(notif)
      db.commit()
      user = db.query(User).filter(User.id == user_id).first()
      if user:
        try:
            await send_alert_email(user.email, "⚠️ Alerte Maintenance Prédictive", message, email_details)
        except Exception as e:
            print(f"Erreur envoi email à {user.email}: {e}")
    else:
        admins = db.query(User).filter(User.role == RoleEnum.admin).all()
        for admin in admins:
            db.add(Notification(user_id=admin.id, message=message))
        db.commit()
        for admin in admins:
            try:
                await send_alert_email(admin.email, "⚠️ Alerte Maintenance Prédictive", message, email_details)
            except Exception as e:
                print(f"Erreur envoi email à {admin.email}: {e}")

def get_notifications_for_user(db: Session, user_id: int):
    return db.query(Notification).filter(Notification.user_id == user_id).order_by(Notification.created_at.desc()).all()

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
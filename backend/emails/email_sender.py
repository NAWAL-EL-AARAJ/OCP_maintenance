from fastapi_mail import FastMail, MessageSchema, ConnectionConfig, MessageType
from config import settings

conf = ConnectionConfig(
    MAIL_USERNAME=settings.mail_username,
    MAIL_PASSWORD=settings.mail_password,
    MAIL_FROM=settings.mail_from,
    MAIL_PORT=settings.mail_port,
    MAIL_SERVER=settings.mail_server,
    MAIL_STARTTLS=False,
    MAIL_SSL_TLS=True,
    USE_CREDENTIALS=True,
)

async def send_alert_email(to_email: str, subject: str, message: str):
    email = MessageSchema(
        subject=subject,
        recipients=[to_email],
        body=f"""
        <div style="font-family: Arial, sans-serif; padding: 20px;">
            <h2 style="color: #00854A;">OCP - Maintenance Prédictive</h2>
            <p>{message}</p>
            <hr style="border: none; border-top: 1px solid #eee;">
            <p style="color: #888; font-size: 12px;">Cet email a été généré automatiquement, merci de ne pas y répondre.</p>
        </div>
        """,
        subtype=MessageType.html,
    )
    fm = FastMail(conf)
    await fm.send_message(email)
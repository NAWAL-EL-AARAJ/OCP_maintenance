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

ETAT_COLORS = {
    "Critique": "#dc2626",
    "Surveillance": "#ea580c",
    "Bon état": "#15803d",
}


def _build_details_rows(details: dict) -> str:
    rows = [
        ("Machine", f"{details.get('machine', 'N/A')} ({details.get('numero', 'N/A')})"),
        ("Site", details.get("site", "N/A")),
        ("État", details.get("etat", "N/A")),
        ("Probabilité de panne", f"{round(details.get('probabilite', 0) * 100)}%"),
        ("Date de la prédiction", details.get("date", "N/A")),
    ]
    return "".join(
        f"""
        <tr>
            <td style="padding:10px 16px; color:#6b7280; font-size:13px; border-bottom:1px solid #f0f0f0; white-space:nowrap;">{label}</td>
            <td style="padding:10px 16px; color:#1f2937; font-size:13px; font-weight:600; border-bottom:1px solid #f0f0f0;">{value}</td>
        </tr>
        """
        for label, value in rows
    )


async def send_alert_email(to_email: str, subject: str, message: str, details: dict | None = None):
    etat = (details or {}).get("etat", "Critique")
    color = ETAT_COLORS.get(etat, "#dc2626")

    if details:
        body = f"""
        <div style="font-family: Arial, Helvetica, sans-serif; background:#f4f5f7; padding:32px 16px;">
          <div style="max-width:560px; margin:0 auto; background:#ffffff; border-radius:12px; overflow:hidden; border:1px solid #e5e7eb;">
            <div style="background:linear-gradient(135deg, #0f6b47, #0d4530); padding:20px 24px;">
              <p style="margin:0; color:#ffffff; font-size:13px; letter-spacing:0.5px; text-transform:uppercase; opacity:0.85;">OCP — Maintenance Prédictive</p>
              <h1 style="margin:6px 0 0; color:#ffffff; font-size:20px;">Alerte machine {etat.lower()}</h1>
            </div>

            <div style="padding:24px;">
              <div style="display:inline-block; background:{color}1a; color:{color}; font-weight:700; font-size:12px; padding:6px 12px; border-radius:999px; margin-bottom:16px;">
                ● État : {etat}
              </div>

              <p style="color:#374151; font-size:14px; line-height:1.6; margin:0 0 20px;">
                Une prédiction vient de classer une machine en état <strong>{etat}</strong>.
                Voici le détail de l'analyse :
              </p>

              <table style="width:100%; border-collapse:collapse; background:#fafafa; border-radius:8px; overflow:hidden; margin-bottom:20px;">
                {_build_details_rows(details)}
              </table>

              <div style="background:#fff7ed; border:1px solid #fed7aa; border-radius:8px; padding:14px 16px; margin-bottom:8px;">
                <p style="margin:0; color:#9a3412; font-size:13px; font-weight:600;">Recommandation</p>
                <p style="margin:6px 0 0; color:#7c2d12; font-size:13px; line-height:1.5;">{details.get('recommandations', 'Aucune recommandation disponible.')}</p>
              </div>
            </div>

            <div style="padding:16px 24px; background:#f9fafb; border-top:1px solid #e5e7eb;">
              <p style="margin:0; color:#9ca3af; font-size:11px;">
                Connectez-vous à la plateforme OCP Maintenance Prédictive pour consulter l'historique complet et le rapport détaillé.
                Cet email a été généré automatiquement, merci de ne pas y répondre.
              </p>
            </div>
          </div>
        </div>
        """
    else:
        body = f"""
        <div style="font-family: Arial, sans-serif; padding: 20px;">
            <h2 style="color: #00854A;">OCP - Maintenance Prédictive</h2>
            <p>{message}</p>
            <hr style="border: none; border-top: 1px solid #eee;">
            <p style="color: #888; font-size: 12px;">Cet email a été généré automatiquement, merci de ne pas y répondre.</p>
        </div>
        """

    email = MessageSchema(
        subject=subject,
        recipients=[to_email],
        body=body,
        subtype=MessageType.html,
    )
    fm = FastMail(conf)
    await fm.send_message(email)
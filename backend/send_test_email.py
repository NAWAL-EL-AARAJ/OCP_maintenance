"""
Script de test : envoie un exemple d'email d'alerte critique.
Usage : python send_test_email.py [email_destinataire]
"""
import asyncio
import sys
from datetime import datetime

from emails.email_sender import send_alert_email

TO_EMAIL = sys.argv[1] if len(sys.argv) > 1 else "maintenencepredictiveocp@ocp.com"

MESSAGE = "⚠️ Alerte : machine Chargeuse C1 en état 'Critique' (probabilité 0.83)"

DETAILS = {
    "machine": "Chargeuse",
    "numero": "C1",
    "site": "Khouribga",
    "etat": "Critique",
    "probabilite": 0.83,
    "recommandations": "Intervention urgente requise. Arrêter la machine si possible.",
    "date": datetime.now().strftime("%d/%m/%Y à %H:%M"),
}


async def main():
    await send_alert_email(TO_EMAIL, "⚠️ Alerte Maintenance Prédictive", MESSAGE, DETAILS)
    print(f"Email de test envoyé à {TO_EMAIL}")


if __name__ == "__main__":
    asyncio.run(main())

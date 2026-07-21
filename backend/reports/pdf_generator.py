import os
from datetime import datetime
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.lib.colors import HexColor
from reportlab.pdfgen import canvas

OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "generated")
os.makedirs(OUTPUT_DIR, exist_ok=True)

OCP_GREEN = HexColor("#00854A")
OCP_GRAY = HexColor("#4A4A4A")

def generate_prediction_report(prediction, machine, user) -> str:
    """Génère un PDF et retourne le chemin du fichier."""
    filename = f"rapport_prediction_{prediction.id}.pdf"
    filepath = os.path.join(OUTPUT_DIR, filename)

    c = canvas.Canvas(filepath, pagesize=A4)
    width, height = A4

    # En-tête
    c.setFillColor(OCP_GREEN)
    c.rect(0, height - 3*cm, width, 3*cm, fill=True, stroke=False)
    c.setFillColor(HexColor("#FFFFFF"))
    c.setFont("Helvetica-Bold", 18)
    c.drawString(2*cm, height - 1.8*cm, "OCP - Maintenance Prédictive")
    c.setFont("Helvetica", 10)
    c.drawString(2*cm, height - 2.5*cm, f"Rapport généré le {datetime.now().strftime('%d/%m/%Y %H:%M')}")

    y = height - 4.5*cm

    # Infos générales
    c.setFillColor(OCP_GRAY)
    c.setFont("Helvetica-Bold", 13)
    c.drawString(2*cm, y, "Informations générales")
    y -= 0.8*cm

    c.setFont("Helvetica", 11)
    infos = [
        f"Utilisateur : {user.nom}",
        f"Machine : {machine.nom} ({machine.numero})",
        f"Type : {machine.type}",
        f"Site : {machine.site}",
    ]
    for line in infos:
        c.drawString(2*cm, y, line)
        y -= 0.6*cm

    y -= 0.4*cm
    c.setFont("Helvetica-Bold", 13)
    c.drawString(2*cm, y, "Données capteurs")
    y -= 0.8*cm

    c.setFont("Helvetica", 11)
    capteurs = [
        f"Température : {prediction.temperature} °C",
        f"Vibration : {prediction.vibration} mm/s",
        f"Pression : {prediction.pression} bar",
        f"Heures de fonctionnement : {prediction.heures_fonctionnement} h",
        f"Régime horaire : {prediction.regime_horaire}",
    ]
    for line in capteurs:
        c.drawString(2*cm, y, line)
        y -= 0.6*cm

    y -= 0.4*cm
    c.setFont("Helvetica-Bold", 13)
    c.drawString(2*cm, y, "Résultat de la prédiction")
    y -= 0.8*cm

    c.setFont("Helvetica-Bold", 12)
    c.setFillColor(OCP_GREEN if prediction.etat == "Bon état" else HexColor("#D9822B") if prediction.etat == "Surveillance" else HexColor("#C0392B"))
    c.drawString(2*cm, y, f"État : {prediction.etat}")
    y -= 0.6*cm
    c.setFillColor(OCP_GRAY)
    c.setFont("Helvetica", 11)
    c.drawString(2*cm, y, f"Probabilité : {prediction.probabilite * 100:.1f}%")
    y -= 0.8*cm

    c.setFont("Helvetica-Bold", 12)
    c.drawString(2*cm, y, "Recommandations :")
    y -= 0.6*cm
    c.setFont("Helvetica", 11)
    c.drawString(2*cm, y, prediction.recommandations or "-")

    c.save()
    return filepath
import os
from datetime import datetime
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.lib.colors import HexColor
from reportlab.pdfgen import canvas

OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "generated")
LOGO_PATH = os.path.join(os.path.dirname(__file__), "assets", "logo.png")
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Palette alignée sur le design de la plateforme (vert OCP)
BRAND = HexColor("#0f6b47")
BRAND_DARK = HexColor("#0d4530")
BRAND_LIGHT = HexColor("#eefbf3")
GRAY_900 = HexColor("#1f2937")
GRAY_600 = HexColor("#4b5563")
GRAY_400 = HexColor("#9ca3af")
BG_CARD = HexColor("#f9fafb")
BORDER = HexColor("#e5e7eb")
WHITE = HexColor("#ffffff")

ETAT_STYLES = {
    "Bon état": (HexColor("#15803d"), HexColor("#eefbf3")),
    "Surveillance": (HexColor("#ea580c"), HexColor("#fff7ed")),
    "Critique": (HexColor("#dc2626"), HexColor("#fef2f2")),
}


def _section_title(c, x, y, title):
    c.setFillColor(BRAND)
    c.roundRect(x, y - 0.05 * cm, 0.3 * cm, 0.45 * cm, 0.06 * cm, stroke=0, fill=1)
    c.setFillColor(GRAY_900)
    c.setFont("Helvetica-Bold", 12.5)
    c.drawString(x + 0.55 * cm, y, title)


def _card(c, x, y, w, h):
    c.setFillColor(BG_CARD)
    c.setStrokeColor(BORDER)
    c.roundRect(x, y, w, h, 0.15 * cm, stroke=1, fill=1)


def _grid_cell(c, x, y, label, value, max_chars=28):
    value = str(value)
    if len(value) > max_chars:
        value = value[: max_chars - 1] + "…"
    c.setFont("Helvetica", 9)
    c.setFillColor(GRAY_400)
    c.drawString(x, y, label)
    c.setFont("Helvetica-Bold", 11.5)
    c.setFillColor(GRAY_900)
    c.drawString(x, y - 0.45 * cm, value)


def _progress_bar(c, x, y, w, h, pct, color):
    c.setFillColor(BORDER)
    c.roundRect(x, y, w, h, h / 2, stroke=0, fill=1)
    fill_w = max(w * pct, h)
    c.setFillColor(color)
    c.roundRect(x, y, fill_w, h, h / 2, stroke=0, fill=1)


def _footer(c, width, page_num=1):
    c.setStrokeColor(BORDER)
    c.setLineWidth(0.5)
    c.line(2 * cm, 1.5 * cm, width - 2 * cm, 1.5 * cm)
    c.setFont("Helvetica", 8)
    c.setFillColor(GRAY_400)
    c.drawString(2 * cm, 1.05 * cm, "Généré automatiquement par la plateforme OCP Maintenance Prédictive")
    c.drawRightString(width - 2 * cm, 1.05 * cm, f"Page {page_num}")


def generate_prediction_report(prediction, machine, user) -> str:
    """Génère un PDF et retourne le chemin du fichier."""
    filename = f"rapport_prediction_{prediction.id}.pdf"
    filepath = os.path.join(OUTPUT_DIR, filename)

    c = canvas.Canvas(filepath, pagesize=A4)
    width, height = A4

    etat_color, etat_bg = ETAT_STYLES.get(prediction.etat, (GRAY_600, BG_CARD))

    # ---------- En-tête ----------
    header_h = 3.6 * cm
    c.setFillColor(BRAND_DARK)
    c.rect(0, height - header_h, width, header_h, fill=True, stroke=False)
    c.setFillColor(BRAND)
    c.rect(0, height - header_h, width, 0.12 * cm, fill=True, stroke=False)

    logo_size = 1.9 * cm
    logo_x, logo_y = 2 * cm, height - header_h / 2 - logo_size / 2
    if os.path.exists(LOGO_PATH):
        c.drawImage(
            LOGO_PATH,
            logo_x,
            logo_y,
            width=logo_size,
            height=logo_size,
            mask="auto",
            preserveAspectRatio=True,
        )

    text_x = logo_x + logo_size + 0.6 * cm
    c.setFillColor(WHITE)
    c.setFont("Helvetica-Bold", 17)
    c.drawString(text_x, height - header_h / 2 + 0.15 * cm, "OCP — Maintenance Prédictive")
    c.setFont("Helvetica", 10)
    c.setFillColor(HexColor("#d7f5e3"))
    c.drawString(text_x, height - header_h / 2 - 0.55 * cm, "Rapport de prédiction")

    c.setFont("Helvetica-Bold", 11)
    c.setFillColor(WHITE)
    c.drawRightString(width - 2 * cm, height - header_h / 2 + 0.15 * cm, f"Rapport #{prediction.id}")
    c.setFont("Helvetica", 9)
    c.setFillColor(HexColor("#d7f5e3"))
    c.drawRightString(
        width - 2 * cm,
        height - header_h / 2 - 0.55 * cm,
        f"Généré le {datetime.now().strftime('%d/%m/%Y à %H:%M')}",
    )

    y = height - header_h - 1.1 * cm

    # ---------- Informations générales ----------
    _section_title(c, 2 * cm, y, "Informations générales")
    y -= 0.6 * cm
    box_h = 2.6 * cm
    _card(c, 2 * cm, y - box_h, width - 4 * cm, box_h)
    info_col_w = (width - 4 * cm) / 2
    infos = [
        ("Utilisateur", user.nom),
        ("Site", machine.site),
        ("Machine", f"{machine.nom} ({machine.numero})"),
        ("Type", machine.type),
    ]
    for i, (label, value) in enumerate(infos):
        col = i % 2
        row = i // 2
        cx = 2.5 * cm + col * info_col_w
        cy = y - 0.75 * cm - row * 1.1 * cm
        _grid_cell(c, cx, cy, label, value)
    y -= box_h + 1 * cm

    # ---------- Données capteurs ----------
    _section_title(c, 2 * cm, y, "Données capteurs")
    y -= 0.6 * cm
    box_h = 2.6 * cm
    _card(c, 2 * cm, y - box_h, width - 4 * cm, box_h)
    col_w = (width - 4 * cm) / 3
    capteurs = [
        ("Température", f"{prediction.temperature} °C"),
        ("Vibration", f"{prediction.vibration} mm/s"),
        ("Pression", f"{prediction.pression} bar"),
        ("Heures de fonctionnement", f"{prediction.heures_fonctionnement} h"),
        ("Régime horaire", f"{prediction.regime_horaire}"),
    ]
    for i, (label, value) in enumerate(capteurs):
        col = i % 3
        row = i // 3
        cx = 2.5 * cm + col * col_w
        cy = y - 0.75 * cm - row * 1.1 * cm
        _grid_cell(c, cx, cy, label, value, max_chars=18)
    y -= box_h + 1 * cm

    # ---------- Résultat de la prédiction ----------
    _section_title(c, 2 * cm, y, "Résultat de la prédiction")
    y -= 0.6 * cm
    box_h = 3.2 * cm
    _card(c, 2 * cm, y - box_h, width - 4 * cm, box_h)

    badge_h = 0.9 * cm
    badge_font_size = 12
    text_w = c.stringWidth(prediction.etat, "Helvetica-Bold", badge_font_size)
    badge_w = 0.85 * cm + text_w + 0.45 * cm
    c.setFillColor(etat_bg)
    c.roundRect(2.5 * cm, y - 0.85 * cm, badge_w, badge_h, badge_h / 2, stroke=0, fill=1)
    c.setFillColor(etat_color)
    c.circle(2.5 * cm + 0.5 * cm, y - 0.85 * cm + badge_h / 2, 0.13 * cm, stroke=0, fill=1)
    c.setFont("Helvetica-Bold", badge_font_size)
    c.drawString(2.5 * cm + 0.85 * cm, y - 0.85 * cm + badge_h / 2 - 0.16 * cm, prediction.etat)

    c.setFont("Helvetica", 9)
    c.setFillColor(GRAY_400)
    c.drawString(2.5 * cm, y - 1.7 * cm, "Probabilité de panne")
    c.setFont("Helvetica-Bold", 11)
    c.setFillColor(GRAY_900)
    c.drawRightString(width - 2.5 * cm, y - 1.7 * cm, f"{prediction.probabilite * 100:.1f}%")
    _progress_bar(c, 2.5 * cm, y - 2.3 * cm, width - 5 * cm, 0.35 * cm, prediction.probabilite, etat_color)
    y -= box_h + 1 * cm

    # ---------- Recommandations ----------
    _section_title(c, 2 * cm, y, "Recommandations")
    y -= 0.6 * cm
    box_h = 2.4 * cm
    c.setFillColor(etat_bg)
    c.setStrokeColor(etat_color)
    c.roundRect(2 * cm, y - box_h, width - 4 * cm, box_h, 0.15 * cm, stroke=1, fill=1)
    c.setFillColor(GRAY_900)
    c.setFont("Helvetica", 10.5)
    c.drawString(2.5 * cm, y - 1.1 * cm, prediction.recommandations or "-")

    _footer(c, width)
    c.save()
    return filepath

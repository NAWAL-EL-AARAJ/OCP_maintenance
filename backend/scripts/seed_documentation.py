"""Importe le contenu de frontend/src/components/PhosphateOverview.jsx dans la table
`documentation`, pour servir de source unique et réutilisable à l'outil chatbot
`search_documentation` (Phase 2 de l'Assistant Maintenance).

Ce script est idempotent : il supprime d'abord les lignes précédemment importées par
lui (marquées par le préfixe de titre "PhosphateOverview :") puis les réinsère, pour
pouvoir être rejoué sans dupliquer si PhosphateOverview.jsx change.

Le contenu ci-dessous est une transcription fidèle des tableaux STEPS / MACHINES /
INDICATEURS / PANNELS de PhosphateOverview.jsx (relu intégralement avant transcription,
le 22/09/2026) — aucune donnée n'est inventée ; les tableaux/listes sont simplement
reformulés en prose pour tenir dans les champs texte de la table `documentation`.

Usage : python scripts/seed_documentation.py
"""
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import SessionLocal
from models.documentation import Documentation

SOURCE_PREFIX = "PhosphateOverview : "

# --- 1. Étapes du processus d'extraction et de valorisation (STEPS) ---------------

STEPS = [
    {
        "num": "1.1",
        "title": "Aménagement des pistes et plateformes",
        "text": (
            "Avant que la moindre opération d'extraction ne commence, une équipe prépare le "
            "terrain sur lequel vont évoluer les engins. Des pistes d'accès sont tracées et des "
            "plateformes de travail sont aménagées pour permettre aux sondeuses, aux draglines et "
            "aux camions de circuler et d'opérer en sécurité. Cette préparation se poursuit en "
            "continu, au fur et à mesure que le front de taille avance dans la mine."
        ),
    },
    {
        "num": "1.2",
        "title": "Foration",
        "text": (
            "Une fois le terrain prêt, les sondeuses entrent en action. Leur rôle est de forer des "
            "trous d'un diamètre standard de 9 pouces, soit 228 millimètres — un diamètre pensé "
            "pour permettre à l'explosif de dégager, une fois en place, une énergie suffisante pour "
            "fragmenter correctement le terrain. La profondeur de chaque trou dépend directement de "
            "la profondeur à laquelle se trouve la couche phosphatée visée. Selon la nature du "
            "terrain, la foration peut se faire par percussion, par rotation, ou en combinant les "
            "deux dans une technique dite roto-percussive. Sur le terrain, ce sont des sondeuses "
            "électriques, comme les Bucyrus-Erie 45R, qui réalisent ce travail."
        ),
    },
    {
        "num": "1.3",
        "title": "Sautage",
        "text": (
            "Les trous une fois forés servent de logement à l'explosif. Sur les sites de Khouribga "
            "par exemple, c'est l'Amonix qui est utilisé, un mélange composé à 94% de nitrate "
            "d'ammonium et à 6% de fuel. Une fois les charges en place, le tir est déclenché, "
            "fragmentant le terrain selon une granulométrie voulue. C'est une étape à haut risque, "
            "strictement encadrée, et dont la qualité conditionne directement l'efficacité de "
            "l'étape suivante : plus la fragmentation est homogène, plus le décapage qui suit sera "
            "facile."
        ),
    },
    {
        "num": "1.4",
        "title": "Décapage",
        "text": (
            "Le sautage a fragmenté les morts-terrains, c'est-à-dire les couches stériles qui "
            "recouvrent le phosphate. Il faut maintenant les retirer pour dégager la ressource. "
            "Trois approches coexistent sur le terrain.\n\n"
            "Décapage par poussage : utilisation de bulldozers ou de scrapers pour pousser le "
            "stérile latéralement. Adapté aux faibles épaisseurs de stérile et aux terrains plats.\n\n"
            "Décapage par cassement : le stérile est déplacé d'un point à un autre du site "
            "directement par les draglines, sans transport sur de longues distances. C'est la "
            "méthode privilégiée — la moins coûteuse et la moins risquée.\n\n"
            "Décapage par transport : le stérile est chargé sur des camions pour être évacué "
            "ailleurs. Coûte plus cher, use davantage le parc matériel et expose à plus de "
            "risques — évité autant que possible."
        ),
    },
    {
        "num": "1.5",
        "title": "Défruitage",
        "text": (
            "Le stérile retiré, la couche phosphatée se retrouve enfin à nu. Des pelles-chargeuses "
            "viennent alors l'extraire : c'est le défruitage, littéralement l'action de récolter le "
            "fruit, par opposition au décapage qui ne fait que dégager le terrain. C'est à cette "
            "étape que le phosphate quitte réellement le sol pour devenir un produit qu'on va "
            "pouvoir traiter."
        ),
    },
    {
        "num": "1.6",
        "title": "Criblage et épierrage",
        "text": (
            "Le phosphate qui sort de la mine n'est pas encore un produit propre : il contient des "
            "cailloux et des débris de tailles variées. Un crible sépare les fractions selon leur "
            "granulométrie, avec un seuil généralement fixé autour de 20 millimètres. Ce qui passe "
            "à travers le crible constitue le produit marchand ; ce qui ne passe pas, le refus, est "
            "écarté et mis en terril directement sur le site de la mine."
        ),
    },
    {
        "num": "1.7",
        "title": "Transport interne",
        "text": (
            "Le phosphate criblé doit maintenant rejoindre les usines de traitement, et le mode de "
            "transport dépend du site. À Khouribga, un pipeline de 235 kilomètres achemine le "
            "phosphate sous forme de pâte liquide jusqu'à Jorf Lasfar. Ailleurs, c'est le train qui "
            "prend le relais, notamment vers Casablanca lorsque le phosphate brut est destiné à "
            "l'export sans transformation. À Boucraa, c'est un convoyeur à bande de 102 kilomètres, "
            "l'un des plus longs au monde, qui relie la mine au port de Laâyoune."
        ),
    },
    {
        "num": "1.8",
        "title": "Mise en stock",
        "text": (
            "Avant d'être affecté à son usage final, qu'il s'agisse d'un traitement chimique local "
            "ou d'un export direct, le phosphate transite par des aires de stockage dédiées. Ces "
            "réserves tampons permettent de lisser les flux entre l'extraction, qui suit son propre "
            "rythme, et la transformation ou l'expédition, qui obéissent à d'autres contraintes."
        ),
    },
    {
        "num": "1.9",
        "title": "Transformation chimique",
        "text": (
            "Dans les usines de Safi et de Jorf Lasfar, le phosphate stocké est lavé, calciné, puis "
            "transformé chimiquement. Le premier produit obtenu est l'acide phosphorique, un "
            "intermédiaire clé de toute la chaîne de valeur du groupe. À partir de cet acide, "
            "plusieurs engrais sont fabriqués : le DAP, le MAP, et surtout le TSP, le triple "
            "superphosphate, un produit haut de gamme dont la production progresse fortement ces "
            "dernières années. Cette montée en puissance des produits transformés, au détriment de "
            "la roche brute vendue telle quelle, traduit une stratégie assumée du groupe : capter "
            "davantage de valeur ajoutée à chaque étape plutôt que de se contenter d'exporter une "
            "matière première."
        ),
    },
    {
        "num": "1.10",
        "title": "Export",
        "text": (
            "Une fois transformé, ou parfois directement sous forme de roche brute, le phosphate "
            "quitte le Maroc par les ports de Casablanca, Safi, El Jadida, ou Laâyoune pour "
            "Boucraa. Les clients se trouvent sur les cinq continents, avec une demande "
            "particulièrement soutenue ces dernières années du côté de l'Asie, de l'Amérique latine "
            "et de l'Afrique. Cette étape dépasse le simple cadre commercial : le Maroc détenant "
            "environ 70% des réserves mondiales connues de phosphate et représentant près d'un "
            "tiers du marché mondial, chaque exportation participe directement à la sécurité "
            "alimentaire d'une bonne partie de la planète."
        ),
    },
    {
        "num": "1.11",
        "title": "Usage final : l'agriculture",
        "text": (
            "Le voyage du phosphate ne s'arrête pas au port. Une fois chez le client, le produit "
            "suit l'un de deux chemins : soit il est épandu directement dans les champs sous forme "
            "d'engrais, apportant au sol le phosphore dont les plantes ont besoin pour croître — le "
            "phosphore étant, avec l'azote et le potassium, l'un des trois nutriments essentiels de "
            "toute culture — soit, si c'est de la roche brute ou de l'acide phosphorique qui a été "
            "exporté, il est retransformé localement pour produire des engrais adaptés aux besoins "
            "agronomiques de la région. Dans les deux cas, la boucle se referme : la roche extraite "
            "d'une mine marocaine finit par nourrir un sol, quelque part dans le monde, pour faire "
            "pousser la nourriture qui alimentera à son tour des populations entières."
        ),
    },
]

# --- 2. Machines et équipements (MACHINES) -----------------------------------------

MACHINES_TABLE = [
    ("Sondeuse (ex. Bucyrus-Erie 45R)", "Fore les trous d'abattage dans le stérile", "Foration"),
    ("Dragline", "Excavatrice à câble — décape et déplace le stérile (cassement)", "Décapage"),
    ("Bulldozer / Scraper", "Pousse ou racle le stérile sur de courtes distances", "Décapage"),
    ("Pelle-chargeuse", "Extrait le phosphate mis à nu après décapage", "Défruitage"),
    ("Camions de transport", "Évacuent le stérile ou acheminent le phosphate", "Décapage / Transport"),
]

MACHINES_TEXT = "\n".join(
    f"- {machine} : {role} (étape concernée : {etape})." for machine, role, etape in MACHINES_TABLE
)

# --- 3. Indicateurs horaires et rendement machine (INDICATEURS) --------------------

INDICATEURS_TABLE = [
    ("RHn", "Régime Horaire Nominal", "Nombre total d'heures disponibles sur la période (ex : 24h/jour)"),
    ("HTP", "Heures Travaillées Potentielles", "Heures pendant lesquelles la machine est disponible et prête à fonctionner"),
    ("HM", "Heures de Marche", "Heures pendant lesquelles la machine a effectivement travaillé"),
    ("HNA / Arrêts", "Heures Non Actives", "Pannes, maintenance, attentes, ravitaillement..."),
]

INDICATEURS_TEXT = (
    "Définitions :\n"
    + "\n".join(f"- {code} ({nom}) : {desc}." for code, nom, desc in INDICATEURS_TABLE)
    + "\n\nRelation entre les indicateurs : RHn = HTP + HNA.\n\n"
    "Calcul du rendement machine : Rendement (%) = (HM / HTP) × 100. Il mesure l'efficacité "
    "réelle par rapport au potentiel disponible.\n\n"
    "Exemple : si une dragline enregistre 18h de marche sur 24h de travail potentiel, son "
    "rendement est de 75 %. C'est cet indicateur que la maintenance prédictive cherche à "
    "améliorer en réduisant les arrêts non planifiés."
)

# --- 4. Distribution en pannels et échantillons (PANNELS) --------------------------

PANNELS_TABLE = [
    (
        "Pannel",
        [
            "Zone géographique délimitée du gisement, exploitée de manière séquentielle.",
            "Chaque pannel fait l'objet d'un plan d'exploitation propre (foration, sautage, décapage).",
        ],
    ),
    (
        "Échantillon",
        [
            "Dans chaque pannel, des carottes ou prélèvements sont réalisés pour analyser la qualité du phosphate.",
            "Les analyses portent notamment sur la teneur en P₂O₅ (pentoxyde de phosphore).",
        ],
    ),
    (
        "Niveaux",
        [
            "Chaque échantillon est analysé par couches géologiques successives (niveaux de profondeur).",
            "La teneur en phosphate varie selon le niveau — cette information guide la profondeur d'extraction.",
            "Exemple : niveau N1 = stérile / niveau N2 = transition / niveau N3 = couche phosphatée rentable.",
        ],
    ),
]

PANNELS_TEXT = "\n\n".join(
    f"{title} :\n" + "\n".join(f"- {pt}" for pt in points) for title, points in PANNELS_TABLE
)


def build_rows():
    rows = []
    for step in STEPS:
        rows.append(
            dict(
                titre=f"{SOURCE_PREFIX}{step['num']} {step['title']}",
                description=step["text"],
                machines_utilisees=None,
                recommandations=None,
            )
        )
    rows.append(
        dict(
            titre=f"{SOURCE_PREFIX}Machines et équipements",
            description=MACHINES_TEXT,
            machines_utilisees=", ".join(m for m, _, _ in MACHINES_TABLE),
            recommandations=None,
        )
    )
    rows.append(
        dict(
            titre=f"{SOURCE_PREFIX}Indicateurs horaires et rendement machine",
            description=INDICATEURS_TEXT,
            machines_utilisees=None,
            recommandations=None,
        )
    )
    rows.append(
        dict(
            titre=f"{SOURCE_PREFIX}Distribution en pannels et échantillons",
            description=PANNELS_TEXT,
            machines_utilisees=None,
            recommandations=None,
        )
    )
    return rows


def seed():
    db = SessionLocal()
    try:
        deleted = (
            db.query(Documentation)
            .filter(Documentation.titre.like(f"{SOURCE_PREFIX}%"))
            .delete(synchronize_session=False)
        )
        rows = build_rows()
        for row in rows:
            db.add(Documentation(**row))
        db.commit()
        print(f"{deleted} ancienne(s) ligne(s) supprimée(s), {len(rows)} ligne(s) importée(s) depuis PhosphateOverview.jsx.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()

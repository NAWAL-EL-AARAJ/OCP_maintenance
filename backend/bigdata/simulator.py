import asyncio
import logging
import random
from datetime import datetime, timedelta

from database import SessionLocal
from models.machine import Machine
from models.prediction import Prediction
from models.user import User, COMPTE_SIMULATEUR_EMAIL
from schemas.prediction import PredictionCreate
from services.prediction_service import create_prediction

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("simulator")

INTERVALLE_SECONDES = 8  # ajustable : baisse-le pour aller plus vite en démo

# Après une prédiction faite à la main sur une machine, le simulateur laisse cette machine
# tranquille pendant ce délai : sinon il écraserait l'état obtenu en quelques secondes.
PAUSE_APRES_PREDICTION_MANUELLE_MIN = 10

# Plages calibrées sur une grille de predict() (pression=2.8, heures=2000, regime=1800).
# Mode "normal" : doit rester dans la zone "Bon état" du modèle, avec marge.
BASELINE = {
    "temperature": (55, 68),  # grille : Bon état garanti jusqu'à 70 °C si vib <= 1.5 ; 68 laisse 2 °C de marge
    "vibration": (0.5, 1.4),  # grille : Bon état jusqu'à 1.5 pour T <= 70 (Surveillance dès 2.0 à 70 °C) ; marge 0.1
    "pression": (2.0, 3.5),
    "heures_fonctionnement": (500, 5000),
    "regime_horaire": (1000, 3000),
}

# Mode "degrade" : doit tomber clairement en Surveillance ou Critique d'après la grille.
DEGRADE = {
    "temperature": (80, 95),  # grille : à partir de 80 °C, jamais Bon état, quelle que soit la vibration
    "vibration": (3.0, 6.0),  # grille : Surveillance dès 3.0 à toute T ; Critique dès 3.0 si T >= 90, et dès 4.5 partout
}

# Probabilité qu'une machine "dérive" vers un état dégradé à cette itération
# (pour obtenir de temps en temps un cas Surveillance/Critique dans la démo)
P_DERIVE = 0.05


def generer_mesure(etat_simule: str) -> dict:
    """Génère une mesure réaliste. Si etat_simule='degrade', pousse les valeurs vers des plages à risque."""
    t_min, t_max = BASELINE["temperature"]
    v_min, v_max = BASELINE["vibration"]
    p_min, p_max = BASELINE["pression"]

    if etat_simule == "degrade":
        # on pousse vers le haut pour température/vibration (signature typique d'une dégradation)
        temperature = random.uniform(*DEGRADE["temperature"])
        vibration = random.uniform(*DEGRADE["vibration"])
        pression = random.uniform(p_min * 0.6, p_min * 0.95)
    else:
        temperature = random.uniform(t_min, t_max)
        vibration = random.uniform(v_min, v_max)
        pression = random.uniform(p_min, p_max)

    return {
        "temperature": round(temperature, 2),
        "vibration": round(vibration, 2),
        "pression": round(pression, 2),
        "heures_fonctionnement": random.randint(*BASELINE["heures_fonctionnement"]),
        "regime_horaire": random.randint(*BASELINE["regime_horaire"]),
    }


def machines_en_pause(db, simulateur_user_id: int) -> set:
    """Machines ayant reçu une prédiction manuelle (faite par un autre compte que le
    simulateur) depuis moins de PAUSE_APRES_PREDICTION_MANUELLE_MIN minutes."""
    # created_at est enregistré avec datetime.utcnow (cf. models/prediction.py)
    limite = datetime.utcnow() - timedelta(minutes=PAUSE_APRES_PREDICTION_MANUELLE_MIN)
    lignes = (
        db.query(Prediction.machine_id)
        .filter(Prediction.user_id != simulateur_user_id, Prediction.created_at >= limite)
        .distinct()
        .all()
    )
    return {machine_id for (machine_id,) in lignes}


async def boucle_simulation():
    db = SessionLocal()

    # Compte "système" dédié au simulateur — voir étape précédente pour la création
    simulateur_user = db.query(User).filter(User.email == COMPTE_SIMULATEUR_EMAIL).first()
    if not simulateur_user:
        logger.error(
            f"Compte simulateur introuvable ({COMPTE_SIMULATEUR_EMAIL}). "
            "Crée-le d'abord (voir snippet fourni), puis relance ce script."
        )
        return

    logger.info(f"Simulateur démarré, intervalle={INTERVALLE_SECONDES}s, user_id={simulateur_user.id}")

    en_pause_precedent = set()
    while True:
        # Termine la transaction précédente : sous MySQL (REPEATABLE READ), une session
        # restée ouverte ne verrait pas les prédictions manuelles faites depuis.
        db.commit()
        machines = db.query(Machine).all()
        if not machines:
            logger.warning("Aucune machine en base — rien à simuler.")

        en_pause = machines_en_pause(db, simulateur_user.id)
        for machine in machines:
            if machine.id in en_pause and machine.id not in en_pause_precedent:
                logger.info(f"Machine {machine.nom} en pause : prédiction manuelle récente, état conservé.")
            if machine.id in en_pause_precedent and machine.id not in en_pause:
                logger.info(f"Machine {machine.nom} : fin de pause, reprise de la simulation.")
        en_pause_precedent = en_pause

        for machine in machines:
            if machine.id in en_pause:
                continue
            etat_simule = "degrade" if random.random() < P_DERIVE else "normal"
            mesure = generer_mesure(etat_simule)

            data = PredictionCreate(machine_id=machine.id, **mesure)
            try:
                prediction = await create_prediction(
                    db, data, user_id=simulateur_user.id, generer_rapport=False
                )
                logger.info(
                    f"[{datetime.now().strftime('%H:%M:%S')}] "
                    f"Machine {machine.nom} -> {prediction.etat} "
                    f"(temp={mesure['temperature']}, vib={mesure['vibration']})"
                )
            except Exception as e:
                logger.error(f"Erreur prédiction machine {machine.id}: {e}")

        await asyncio.sleep(INTERVALLE_SECONDES)


if __name__ == "__main__":
    asyncio.run(boucle_simulation())
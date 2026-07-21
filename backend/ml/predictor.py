import random

def predict(features: dict) -> dict:
    """
    Mock temporaire — sera remplacé par le vrai Random Forest à la fin.
    features attendu: temperature, vibration, pression, heures_fonctionnement, regime_horaire
    """
    etat = random.choice(["Bon état", "Surveillance", "Critique"])
    proba = round(random.uniform(0.5, 0.99), 2)

    recommandations = {
        "Bon état": "Aucune action requise. Continuer la surveillance de routine.",
        "Surveillance": "Planifier une inspection préventive dans les prochains jours.",
        "Critique": "Intervention urgente requise. Arrêter la machine si possible."
    }

    return {
        "etat": etat,
        "probabilite": proba,
        "recommandations": recommandations[etat]
    }
import joblib
import os
import pandas as pd

MODEL_PATH = os.path.join(os.path.dirname(__file__), "model.pkl")
model = joblib.load(MODEL_PATH)

FEATURE_NAMES = ["temperature", "vibration", "pression", "heures_fonctionnement", "regime_horaire"]

RECOMMANDATIONS = {
    "Bon état": "Aucune action requise. Continuer la surveillance de routine.",
    "Surveillance": "Planifier une inspection préventive dans les prochains jours.",
    "Critique": "Intervention urgente requise. Arrêter la machine si possible.",
}

def proba_vers_etat(proba: float) -> str:
    if proba > 0.7:
        return "Critique"
    elif proba > 0.3:
        return "Surveillance"
    else:
        return "Bon état"

def predict(features: dict) -> dict:
    X = pd.DataFrame([[
        features["temperature"],
        features["vibration"],
        features["pression"],
        features["heures_fonctionnement"],
        features["regime_horaire"],
    ]], columns=FEATURE_NAMES)

    proba_panne = model.predict_proba(X)[0][1]  # probabilité de la classe "1" (panne)
    etat = proba_vers_etat(proba_panne)

    return {
        "etat": etat,
        "probabilite": round(float(proba_panne), 2),
        "recommandations": RECOMMANDATIONS[etat],
    }
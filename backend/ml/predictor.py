import joblib
import os
import pandas as pd

MODEL_PATH = os.path.join(os.path.dirname(__file__), "model.pkl")

# Depuis retrain_model.py, le pickle contient un artefact enrichi
# (modèle + ordre des features + classes + seuil de décision sur "Critique"),
# et non plus directement l'objet RandomForestClassifier.
artefact = joblib.load(MODEL_PATH)
model = artefact["model"]
FEATURE_NAMES = artefact["features_ordre"]
CLASSES = artefact["classes"]
SEUIL_CRITIQUE = artefact["seuil_critique"]
IDX_CRITIQUE = artefact["idx_critique"]

RECOMMANDATIONS = {
    "Bon état": "Aucune action requise. Continuer la surveillance de routine.",
    "Surveillance": "Planifier une inspection préventive dans les prochains jours.",
    "Critique": "Intervention urgente requise. Arrêter la machine si possible.",
}


def _decider_etat(probas) -> tuple[str, float]:
    """Reprend exactement la logique de seuil de retrain_model.py (predire_avec_seuil),
    appliquée à une seule observation : recall > precision sur la classe Critique."""
    if probas[IDX_CRITIQUE] >= SEUIL_CRITIQUE:
        return "Critique", float(probas[IDX_CRITIQUE])
    autres_idx = [i for i in range(len(CLASSES)) if i != IDX_CRITIQUE]
    best_idx = max(autres_idx, key=lambda i: probas[i])
    return CLASSES[best_idx], float(probas[best_idx])


def predict(features: dict) -> dict:
    row = {
        "temperature": features["temperature"],
        "vibration": features["vibration"],
        "pression": features["pression"],
        "heures_fonctionnement": features["heures_fonctionnement"],
        "regime_horaire": features["regime_horaire"],
    }
    X = pd.DataFrame([row])[FEATURE_NAMES]

    probas = model.predict_proba(X)[0]
    etat, confiance = _decider_etat(probas)

    return {
        "etat": etat,
        "probabilite": round(confiance, 2),
        "recommandations": RECOMMANDATIONS[etat],
    }

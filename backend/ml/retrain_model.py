"""
Réentraîne le modèle avec la version de scikit-learn actuellement installée,
pour éviter l'InconsistentVersionWarning au chargement du pickle.
Reprend exactement le pipeline du notebook notebooks/train_model.ipynb.
"""
import os
import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, confusion_matrix

BASE_DIR = os.path.dirname(__file__)
DATA_PATH = os.path.join(BASE_DIR, "notebooks", "data", "telemetry_synthetique.csv")  # <-- nom EXACT de ton fichier
MODEL_PATH = os.path.join(BASE_DIR, "model.pkl")

FEATURES = ["temperature", "vibration", "pression", "heures_fonctionnement", "regime_horaire"]
TARGET = "etat"

# ------------------------------------------------------------------
# Chargement — le dataset synthétique a déjà les bonnes colonnes,
# pas besoin de sélection ni de renommage
# ------------------------------------------------------------------
df = pd.read_csv(DATA_PATH)
df = df.drop_duplicates()

X = df[FEATURES]
y = df[TARGET]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

print("Répartition train :", y_train.value_counts().to_dict())
print("Répartition test  :", y_test.value_counts().to_dict())

# ------------------------------------------------------------------
# Entraînement
# ------------------------------------------------------------------
model = RandomForestClassifier(
    n_estimators=300,
    max_depth=12,
    min_samples_leaf=5,
    class_weight="balanced",
    random_state=42,
    n_jobs=-1,
)
model.fit(X_train, y_train)

classes = list(model.classes_)
idx_critique = classes.index("Critique")

# ------------------------------------------------------------------
# Seuil de décision personnalisé sur la classe Critique
# (recall > precision : mieux vaut une fausse alerte qu'une panne ratée)
# ------------------------------------------------------------------
SEUIL_CRITIQUE = 0.30

def predire_avec_seuil(probas, classes, idx_critique, seuil):
    resultats = []
    for p in probas:
        if p[idx_critique] >= seuil:
            resultats.append("Critique")
        else:
            autres_idx = [i for i in range(len(classes)) if i != idx_critique]
            resultats.append(classes[max(autres_idx, key=lambda i: p[i])])
    return resultats

proba_test = model.predict_proba(X_test)
y_pred_defaut = model.predict(X_test)
y_pred_seuil = predire_avec_seuil(proba_test, classes, idx_critique, SEUIL_CRITIQUE)

ordre = ["Bon état", "Surveillance", "Critique"]

print("\n=== Sans seuil personnalisé (argmax) ===")
print(classification_report(y_test, y_pred_defaut, labels=ordre))

print("\n=== Avec seuil personnalisé (Critique >=", SEUIL_CRITIQUE, ") ===")
print(classification_report(y_test, y_pred_seuil, labels=ordre))
print("Matrice de confusion :\n", confusion_matrix(y_test, y_pred_seuil, labels=ordre))

# ------------------------------------------------------------------
# Sauvegarde — même format artefact attendu par predictor.py
# ------------------------------------------------------------------
artefact = {
    "model": model,
    "features_ordre": FEATURES,
    "classes": classes,
    "seuil_critique": SEUIL_CRITIQUE,   
    "idx_critique": idx_critique,
}
joblib.dump(artefact, MODEL_PATH)
print(f"\nModèle réentraîné et sauvegardé dans {MODEL_PATH}")
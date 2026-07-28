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
from sklearn.metrics import classification_report

BASE_DIR = os.path.dirname(__file__)
DATA_PATH = os.path.join(BASE_DIR, "notebooks", "data", "synthetic_telemetry_data.csv")
MODEL_PATH = os.path.join(BASE_DIR, "model.pkl")

FEATURES = ["temperature", "vibration", "pression", "heures_fonctionnement", "regime_horaire"]

df = pd.read_csv(DATA_PATH)

df_ml = df[["engine_temp_c", "vibration_level", "oil_pressure_psi", "engine_hours", "engine_rpm", "engine_failure_imminent"]].copy()
df_ml = df_ml.drop_duplicates()
df_ml = df_ml.rename(columns={
    "engine_temp_c": "temperature",
    "vibration_level": "vibration",
    "oil_pressure_psi": "pression",
    "engine_hours": "heures_fonctionnement",
    "engine_rpm": "regime_horaire",
})

X = df_ml[FEATURES]
y = df_ml["engine_failure_imminent"]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

model = RandomForestClassifier(
    n_estimators=300,
    max_depth=12,
    class_weight="balanced",
    random_state=42,
)
model.fit(X_train, y_train)

y_pred = model.predict(X_test)
print(classification_report(y_test, y_pred))

joblib.dump(model, MODEL_PATH)
print(f"Modèle réentraîné et sauvegardé dans {MODEL_PATH}")

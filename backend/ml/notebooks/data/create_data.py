# -*- coding: utf-8 -*-
"""
Génération d'un dataset synthétique de télémétrie pour engins d'extraction
(dragline / bulldozer / chargeuse), inspiré de la structure du dataset
Vehicle Maintenance Telemetry Data, mais avec suffisamment de cas de
panne pour permettre une évaluation fiable du modèle.

Principe : au lieu de tirer des lignes au hasard, on simule la VIE de
chaque machine heure par heure. Certaines machines connaissent une
dégradation progressive (température/vibration qui montent, pression qui
baisse) menant à une panne ; la cible (etat) découle directement de ce
processus simulé, pas d'un seuil statistique arbitraire.
"""

import numpy as np
import pandas as pd

RANDOM_STATE = 42
rng = np.random.default_rng(RANDOM_STATE)

# ------------------------------------------------------------------
# Paramètres de simulation
# ------------------------------------------------------------------
N_MACHINES = 45
LIFE_MIN, LIFE_MAX = 120, 420          # nombre de mesures (heures) par machine
P_FAIL = 0.35                           # 35% des machines connaissent une panne
P_ANOMALIE_TRANSITOIRE = 0.015          # bruit ponctuel qui ne mène pas à une panne

# Plages "saines" (physiquement réalistes, cohérentes avec CALIBRATION_RANGES)
BASELINE = {
    "temperature": (45, 65),      # °C
    "vibration": (0.5, 2.5),      # mm/s
    "pression": (8, 14),          # bar
    "regime_horaire": (1300, 2100),  # tr/min
}

# Bornes physiques absolues (jamais dépassées, même en dégradation)
BOUNDS = {
    "temperature": (10, 130),
    "vibration": (0, 12),
    "pression": (0, 20),
    "regime_horaire": (0, 3000),
}

records = []

for machine_id in range(1, N_MACHINES + 1):
    life_hours = rng.integers(LIFE_MIN, LIFE_MAX)
    base_temp = rng.uniform(*BASELINE["temperature"])
    base_vib = rng.uniform(*BASELINE["vibration"])
    base_pres = rng.uniform(*BASELINE["pression"])
    base_rpm = rng.uniform(*BASELINE["regime_horaire"])
    start_hours = rng.uniform(0, 15000)  # âge de la machine au début de l'observation

    will_fail = rng.random() < P_FAIL
    if will_fail:
        degrad_start = rng.integers(int(life_hours * 0.65), int(life_hours * 0.92))
    else:
        degrad_start = life_hours + 1  # jamais atteint dans la période observée

    for h in range(life_hours):
        heures_fonctionnement = start_hours + h

        if will_fail and h >= degrad_start:
            # --- fenêtre de dégradation progressive avant panne ---
            progress = (h - degrad_start) / max(1, (life_hours - 1 - degrad_start))
            progress = min(progress, 1.0)
            temperature = base_temp + progress * rng.uniform(35, 55) + rng.normal(0, 2)
            vibration = base_vib + progress * rng.uniform(4, 7) + rng.normal(0, 0.3)
            pression = base_pres - progress * rng.uniform(3, 8) + rng.normal(0, 0.5)  # perte de pression
            regime_horaire = base_rpm + rng.normal(0, 50 + progress * 200)  # instabilité croissante
            etat = "Critique" if progress > 0.75 else "Surveillance"
        else:
            # --- fonctionnement normal, avec anomalies transitoires rares ---
            temperature = base_temp + rng.normal(0, 3)
            vibration = base_vib + rng.normal(0, 0.4)
            pression = base_pres + rng.normal(0, 1.0)
            regime_horaire = base_rpm + rng.normal(0, 60)
            if rng.random() < P_ANOMALIE_TRANSITOIRE:
                etat = "Surveillance"
                temperature += rng.uniform(6, 14)
                vibration += rng.uniform(1, 2.5)
            else:
                etat = "Bon état"

        # bornage physique (jamais de valeur absurde)
        temperature = np.clip(temperature, *BOUNDS["temperature"])
        vibration = np.clip(vibration, *BOUNDS["vibration"])
        pression = np.clip(pression, *BOUNDS["pression"])
        regime_horaire = np.clip(regime_horaire, *BOUNDS["regime_horaire"])

        records.append({
            "machine_id": machine_id,
            "heures_fonctionnement": round(float(heures_fonctionnement), 1),
            "temperature": round(float(temperature), 2),
            "vibration": round(float(vibration), 2),
            "pression": round(float(pression), 2),
            "regime_horaire": round(float(regime_horaire), 1),
            "etat": etat,
        })

df = pd.DataFrame(records)

# ------------------------------------------------------------------
# Vérifications
# ------------------------------------------------------------------
print("Nombre total de lignes :", len(df))
print("Nombre de machines :", df["machine_id"].nunique())
print("\nRépartition des classes :")
print(df["etat"].value_counts())
print("\nRépartition en % :")
print((df["etat"].value_counts(normalize=True) * 100).round(2))
print("\nAperçu statistique des features :")
print(df[["temperature", "vibration", "pression", "heures_fonctionnement", "regime_horaire"]].describe().round(2))

import os

output_path = os.path.join(
    os.path.dirname(__file__),
    "telemetry_synthetique.csv"
)

df.to_csv(output_path, index=False)

print(f"Dataset sauvegardé dans : {output_path}")
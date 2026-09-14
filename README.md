# OCP Maintenance Prédictive

Application web de maintenance prédictive à base d'intelligence artificielle pour les engins d'extraction du phosphate (draglines, bulldozers, chargeuses) — Projet de Fin d'Année, Groupe OCP, site de Benguerir.

> Repo privé — usage personnel uniquement.

---

## Sommaire

- [Stack technique](#stack-technique)
- [Structure du projet](#structure-du-projet)
- [Prérequis](#prérequis)
- [Installation](#installation)
- [Variables d'environnement](#variables-denvironnement)
- [Lancer le projet](#lancer-le-projet)
- [Module IA](#module-ia)
- [Rôles utilisateurs](#rôles-utilisateurs)
- [Documentation API](#documentation-api)
- [Problèmes connus & solutions](#problèmes-connus--solutions)
- [Roadmap](#roadmap)

---

## Stack technique

**Frontend** : React + Vite + Tailwind CSS + React Router + Axios + Recharts + lucide-react
**Backend** : FastAPI + SQLAlchemy + SQLite (dev) + JWT + Pydantic + Uvicorn
**ML** : scikit-learn (Random Forest), pandas, joblib
**Autres** : ReportLab (génération PDF), fastapi-mail (SMTP)
**Environnement** : Anaconda (env `ocp-backend`, Python 3.11)

---

## Structure du projet

```
ocp-maintenance/
├── backend/
│   ├── main.py, database.py, config.py, .env
│   ├── models/            (user, machine, prediction, report, notification, documentation)
│   ├── schemas/            (pydantic, 1 fichier par ressource)
│   ├── routes/              (auth, machines, predictions, reports, notifications, documentation, dashboard, users)
│   ├── services/              (logique métier)
│   ├── auth/                    (jwt_handler, hashing, dependencies)
│   ├── ml/
│   │   ├── predictor.py
│   │   ├── model.pkl
│   │   └── notebooks/
│   │       ├── train_model_evaluation.ipynb
│   │       └── data/
│   │           └── telemetry_synthetique.csv
│   ├── reports/                    (pdf_generator.py, generated/)
│   ├── emails/                      (email_sender.py)
│   └── static/uploads/                (photos de profil)
└── frontend/
    └── src/
        ├── pages/    (Login, Dashboard, Machines, NewPrediction, PredictionHistory, Reports, Notifications, Documentation, Profile, Users, Statistics)
        ├── layouts/   (Sidebar, Navbar, MainLayout)
        ├── components/ (EtatBadge, StatCard, modals CRUD)
        ├── services/    (api.js avec intercepteur JWT, + 1 service par ressource)
        └── context/      (AuthContext)
```

---

## Prérequis

- [Anaconda](https://www.anaconda.com/download) (Python 3.11)
- [Node.js](https://nodejs.org/) 18+ et npm
- Git

---

## Installation

### 1. Cloner le repo

```bash
git clone https://github.com/NAWAL-EL-AARAJ/OCP_maintenance.git
cd OCP_maintenance
```

### 2. Backend

```bash
cd backend

# Créer et activer l'environnement Conda
conda create -n ocp-backend python=3.11
conda activate ocp-backend

# Installer les dépendances
pip install -r requirements.txt --break-system-packages
```

⚠️ **Important** : forcer `bcrypt==4.0.1` si ce n'est pas déjà dans `requirements.txt` — les versions 5.x cassent `passlib` :

```bash
pip install bcrypt==4.0.1
```

### 3. Frontend

```bash
cd ../frontend
npm install
```

---

## Variables d'environnement

Créer un fichier `backend/.env` (jamais commité, déjà dans `.gitignore`) :

```env
SECRET_KEY=change-moi-en-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60

DATABASE_URL=sqlite:///./ocp_maintenance.db

SEUIL_ALERTE=0.30

# SMTP (optionnel, en cours de finalisation — voir Problèmes connus)
MAIL_USERNAME=
MAIL_PASSWORD=
MAIL_FROM=
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
```

---

## Lancer le projet

### Backend (depuis `backend/`, env `ocp-backend` activé)

```bash
uvicorn main:app --reload --port 8000
```

- API : http://localhost:8000
- Documentation interactive Swagger : http://localhost:8000/docs

### Frontend (depuis `frontend/`)

```bash
npm run dev
```

- App : http://localhost:5173

### Créer le premier compte administrateur

Pas d'inscription publique — créer le premier admin directement en base ou via un script `create_admin.py` (à adapter selon l'implémentation actuelle), puis gérer les comptes suivants depuis l'interface (module Utilisateurs).

---

## Module IA

### Réentraîner le modèle

```bash
cd backend/ml
python retrain_model.py
```

Le script charge `notebooks/data/telemetry_synthetique.csv`, entraîne un `RandomForestClassifier`, applique le seuil de décision personnalisé sur la classe `Critique`, puis sauvegarde l'artefact dans `model.pkl` :

```python
artefact = {
    "model": model,
    "features_ordre": FEATURES,
    "classes": classes,
    "seuil_critique": SEUIL_CRITIQUE,
    "idx_critique": idx_critique,
}
```

### Notebook d'évaluation complète (métriques + graphes)

```bash
cd backend/ml/notebooks
jupyter notebook train_model_evaluation.ipynb
```

Contient : rapport de classification, matrice de confusion, comparaison précision/rappel/F1 par classe, courbes ROC et précision-rappel, effet du seuil de décision, importance des variables.

### Régénérer le dataset synthétique

Le dataset Kaggle réel ne contenant que 7 cas de panne (insuffisant pour évaluer le modèle), les données sont simulées par trajectoires de dégradation :

```bash
cd backend/ml/notebooks/data
python generate_dataset.py
```

Paramètres ajustables en tête de script : `N_MACHINES`, `P_FAIL`, plages `BASELINE`/`BOUNDS`.

### Features et seuil

| Feature | Unité |
|---|---|
| `temperature` | °C |
| `vibration` | mm/s |
| `pression` | bar |
| `heures_fonctionnement` | h |
| `regime_horaire` | tr/min |

Seuil de décision `Critique` : **0.30** (privilégie le rappel — mieux vaut une fausse alerte qu'une panne ratée).

---

## Rôles utilisateurs

| Rôle | Droits |
|---|---|
| `admin` | CRUD complet (machines, utilisateurs, documentation), consulte tout, accède Statistiques |
| `maintenance` | Consulte machines, lance des prédictions, consulte historique/rapports/documentation, reçoit les alertes |

---

## Documentation API

Générée automatiquement par FastAPI (Swagger/OpenAPI) : http://localhost:8000/docs

Principaux groupes d'endpoints : `/auth`, `/machines`, `/predictions`, `/reports`, `/notifications`, `/dashboard`, `/statistics`, `/documentation`, `/users`.

---

## Problèmes connus & solutions

| Problème | Solution |
|---|---|
| `bcrypt` 5.x casse `passlib` | Forcer `bcrypt==4.0.1` |
| `conda activate` ne fonctionne pas dans PowerShell / Antigravity | `conda init powershell` + ajouter le hook Conda dans `$PROFILE` (`Microsoft.PowerShell_profile.ps1`) |
| Envoi d'emails SMTP en timeout | Fonctionnalité codée mais bloquée par le réseau utilisé en dev, pas un bug applicatif — à tester sur un autre réseau |
| `.env` committé par erreur | Vérifier `.gitignore` avant tout commit ; si ça arrive, nettoyer l'historique Git et régénérer tous les secrets exposés |

---

## Roadmap

- [ ] Finaliser l'envoi effectif des emails d'alerte (SMTP)
- [ ] Réentraîner avec des données capteurs réelles OCP
- [ ] Migration SQLite → PostgreSQL
- [ ] Déploiement sur infrastructure dédiée

---

## Auteur

**Nawal El-Aaraj** — ENSET Mohammedia, Filière Big Data & Cloud Computing

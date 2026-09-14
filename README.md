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

**Frontend** : React + Vite + Tailwind CSS + React Router + Axios + Recharts + lucide-react + GSAP/Lenis + React Three Fiber (page À propos)
**Backend** : FastAPI + SQLAlchemy + MySQL + JWT + Pydantic + Uvicorn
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
│   ├── routes/              (auth, machines, predictions, reports, notifications, documentation, dashboard, statistics, users)
│   ├── services/              (logique métier)
│   ├── auth/                    (jwt_handler, hashing, dependencies)
│   ├── send_test_email.py         (script pour tester l'envoi SMTP)
│   ├── ml/
│   │   ├── predictor.py
│   │   ├── model.pkl
│   │   └── notebooks/
│   │       ├── entrainement notebook.ipynb
│   │       └── data/
│   │           ├── create_data.py
│   │           └── telemetry_synthetique.csv
│   ├── reports/                    (pdf_generator.py, generated/)
│   ├── emails/                      (email_sender.py)
│   └── static/uploads/                (photos de profil)
└── frontend/
    └── src/
        ├── pages/    (About, Login, Dashboard, Machines, NewPrediction, PredictionHistory, Reports, Notifications, Documentation, Profile, Users, Statistiques)
        ├── layouts/   (Sidebar, Navbar, MainLayout)
        ├── components/ (EtatBadge, StatCard, Hero3D, MachineDetailsModal, MachineFormModal, UserFormModal, PhosphateOverview, ui/)
        ├── services/    (api.js avec intercepteur JWT, + 1 service par ressource)
        └── context/      (AuthContext)
```

---

## Prérequis

- [Anaconda](https://www.anaconda.com/download) (Python 3.11)
- [Node.js](https://nodejs.org/) 18+ et npm
- Git
- Un serveur **MySQL** (ex: [XAMPP](https://www.apachefriends.org/download.html) — plus simple pour un projet étudiant, inclut phpMyAdmin)

---

## Installation

### 1. Cloner le repo

```bash
git clone https://github.com/NAWAL-EL-AARAJ/OCP_maintenance.git
cd OCP_maintenance
```

### 2. Base de données MySQL

- Démarre MySQL (dans XAMPP Control Panel : bouton **Start** sur la ligne MySQL — Apache/phpMyAdmin ne sont pas nécessaires pour faire tourner l'app, seulement pour consulter la base visuellement)
- Crée une base vide nommée `ocp_maintenance` (via [http://localhost/phpmyadmin](http://localhost/phpmyadmin) → Databases → collation `utf8mb4_unicode_ci`)
- Les tables sont créées automatiquement au premier lancement du backend (`Base.metadata.create_all`, dans `main.py`)

### 3. Backend

```bash
cd backend

# Créer et activer l'environnement Conda
conda create -n ocp-backend python=3.11
conda activate ocp-backend

# Installer les dépendances
pip install -r requirements.txt
```

`bcrypt==4.0.1` est déjà épinglé dans `requirements.txt` (les versions 5.x cassent `passlib`) — rien à faire de plus.

### 4. Frontend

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

DATABASE_URL=mysql+pymysql://root:@127.0.0.1:3306/ocp_maintenance

SEUIL_ALERTE=0.75

MAIL_USERNAME=ton-adresse@gmail.com
MAIL_PASSWORD=un-mot-de-passe-d-application-gmail
MAIL_FROM=ton-adresse@gmail.com
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=465
```

> `SEUIL_ALERTE` est déclaré dans `config.py` mais **n'est actuellement utilisé nulle part dans le code** — le vrai seuil de décision qui détermine l'état "Critique" est encodé en dur dans le modèle entraîné (`SEUIL_CRITIQUE = 0.30` dans `ml/retrain_model.py`, voir [Module IA](#module-ia)). À nettoyer ou à brancher réellement plus tard.

`MAIL_PASSWORD` doit être un **mot de passe d'application** Gmail (16 caractères, généré via Google Account → Sécurité → Mots de passe des applications, nécessite la validation en 2 étapes activée), pas le vrai mot de passe du compte.

---

## Lancer le projet

### Backend (depuis `backend/`, env `ocp-backend` activé, MySQL démarré)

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
- Page publique (sans connexion) : http://localhost:5173/about

### Créer le premier compte administrateur

Pas d'inscription publique, et pas encore de script dédié. Le plus simple : lancer ce snippet une fois, depuis `backend/` (env `ocp-backend` activé) :

```bash
python -c "
from database import SessionLocal
from models.user import User, RoleEnum
from auth.hashing import hash_password

db = SessionLocal()
admin = User(
    nom='Admin',
    email='admin@ocp.com',
    hashed_password=hash_password('change-moi'),
    role=RoleEnum.admin,
)
db.add(admin)
db.commit()
print('Admin créé :', admin.email)
db.close()
"
```

Les comptes suivants (admins ou agents de maintenance) se créent ensuite depuis l'interface (module Utilisateurs, réservé aux admins).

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

`predictor.py` charge cet artefact (et non le modèle brut) — si tu modifies la structure de l'artefact dans `retrain_model.py`, pense à mettre à jour `predictor.py` en conséquence.

### Notebook d'évaluation complète (métriques + graphes)

```bash
cd backend/ml/notebooks
jupyter notebook "entrainement notebook.ipynb"
```

Contient : rapport de classification, matrice de confusion, comparaison précision/rappel/F1 par classe, courbes ROC et précision-rappel, effet du seuil de décision, importance des variables. Les graphes générés (`courbes_roc.png`, `matrice_confusion.png`, `feature_importance.png`, `metriques_par_classe.png`) sont déjà sauvegardés dans le dossier.

### Régénérer le dataset synthétique

Le dataset Kaggle réel ne contenant que 7 cas de panne (insuffisant pour évaluer le modèle), les données sont simulées par trajectoires de dégradation :

```bash
cd backend/ml/notebooks/data
python create_data.py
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
| `admin` | CRUD complet (machines, utilisateurs, documentation), consulte tout, accède Statistiques, seul rôle pouvant supprimer un rapport |
| `maintenance` | Consulte machines, lance des prédictions, consulte historique/rapports/documentation, gère son propre profil, reçoit les alertes |

---

## Documentation API

Générée automatiquement par FastAPI (Swagger/OpenAPI) : http://localhost:8000/docs

Principaux groupes d'endpoints : `/auth`, `/machines`, `/predictions`, `/reports`, `/notifications`, `/dashboard`, `/statistics`, `/documentation`, `/users`.

---

## Problèmes connus & solutions

| Problème | Solution |
|---|---|
| `bcrypt` 5.x casse `passlib` | Déjà réglé — `bcrypt==4.0.1` épinglé dans `requirements.txt` |
| `conda activate` ne fonctionne pas dans PowerShell / Antigravity | `conda init powershell` + ajouter le hook Conda dans `$PROFILE` (`Microsoft.PowerShell_profile.ps1`) |
| `VARCHAR requires a length on dialect mysql` au premier lancement sur MySQL | Tous les `Column(String, ...)` sans taille doivent être remplacés par `String(n)` ou `Text` — déjà fait sur tous les modèles actuels, à surveiller si tu ajoutes une nouvelle colonne `String` |
| `.env` committé par erreur | Vérifier `.gitignore` avant tout commit ; si ça arrive, nettoyer l'historique Git et régénérer tous les secrets exposés |

---

## Roadmap

- [ ] Nettoyer/brancher réellement `SEUIL_ALERTE` (actuellement mort dans `config.py`)
- [ ] Script `create_admin.py` officiel (au lieu du snippet manuel)
- [ ] Réentraîner avec des données capteurs réelles OCP
- [ ] Déploiement sur infrastructure dédiée

---

## Auteur

**Nawal El-Aaraj** — ENSET Mohammedia, Filière Big Data & Cloud Computing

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
- [Lancer le projet avec Docker](#lancer-le-projet-avec-docker)
- [Module IA](#module-ia)
- [Assistant Maintenance (chatbot)](#assistant-maintenance-chatbot)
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
│   ├── alembic/                 (migrations — voir Assistant Maintenance)
│   ├── models/            (user, machine, prediction, report, notification, documentation, task, chat)
│   ├── schemas/            (pydantic, 1 fichier par ressource)
│   ├── routes/              (auth, machines, predictions, reports, notifications, documentation, dashboard, statistics, users, tasks, chat)
│   ├── services/              (logique métier)
│   ├── auth/                    (jwt_handler, hashing, dependencies)
│   ├── chatbot/                    (assistant IA — voir section dédiée)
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
│   ├── tests/                        (pytest — outils, RBAC, endpoint /api/chat)
│   └── static/uploads/                (photos de profil)
└── frontend/
    └── src/
        ├── pages/    (About, Login, Dashboard, Machines, NewPrediction, PredictionHistory, Reports, Notifications, Documentation, Profile, Users, Statistiques, Tasks)
        ├── layouts/   (Sidebar, Navbar, MainLayout)
        ├── components/ (EtatBadge, StatCard, Hero3D, MachineDetailsModal, MachineFormModal, UserFormModal, PhosphateOverview, ui/, chat/)
        ├── hooks/        (useChatStream)
        ├── services/    (api.js avec intercepteur JWT, + 1 service par ressource)
        └── context/      (AuthContext, ChatPageContext)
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
- Les tables sont créées automatiquement au premier lancement du backend (`Base.metadata.create_all`, dans `main.py`) — suffisant pour une base neuve
- Si tu avais déjà une base d'avant l'Assistant Maintenance (Phase 1), lance en plus `cd backend && alembic upgrade head` pour ajouter les tables `chat_*`/`maintenance_tasks` et enrichir `notifications`
- Pour activer la recherche documentaire du chatbot (Phase 2), lance `cd backend && python scripts/seed_documentation.py` — importe le contenu de `PhosphateOverview.jsx` dans la table `documentation` (rejouable sans dupliquer)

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

## Lancer le projet avec Docker

Alternative à l'installation manuelle ci-dessus : `docker compose up` construit et démarre les
3 services (base MariaDB, backend, frontend) en une seule commande. Testé de bout en bout
(build, démarrage, création automatique des tables, import de la documentation, login réel).

### Avant de lancer `docker compose up`

1. **Installer Docker Desktop** (Windows/Mac) ou Docker Engine + Compose plugin (Linux), et le laisser démarré.
2. **Arrêter tes serveurs locaux** s'ils tournent (`uvicorn` sur le port 8000, `npm run dev` sur le
   port 5173, et MySQL/XAMPP si tu veux que le conteneur `db` utilise le port 3306) — sinon Windows
   route `localhost` vers **ton process local en priorité** sur celui de Docker, et tu obtiens des
   résultats incohérents (vécu en testant : mon curl vers `127.0.0.1:8000` tombait sur un vieux
   `uvicorn` local avec une autre base, pas sur le conteneur). Docker n'a pas besoin que MySQL/XAMPP
   tourne : la base vit dans son propre conteneur.
3. **Backend** : `backend/.env` doit déjà exister avec tes vrais secrets (`SECRET_KEY`, `MAIL_*`,
   `GROQ_API_KEY`...) — c'est le même fichier que pour un lancement local, docker-compose le lit tel quel.
   Seul `DATABASE_URL` y est ignoré : docker-compose le remplace pour pointer vers le conteneur `db`.
4. **Racine du repo** : copie `.env.example` en `.env` et choisis un mot de passe pour la base :
   ```bash
   cp .env.example .env
   ```

### Démarrer

```bash
docker compose up -d --build
```

- Frontend : http://localhost:5173
- Backend : http://localhost:8000 (Swagger : http://localhost:8000/docs)

Au tout premier démarrage sur un volume vide, MariaDB exécute automatiquement tout `.sql` placé dans
`db/init/` — c'est là qu'on met un export de la base locale (`mysqldump`), pour retrouver directement
les mêmes comptes/machines/prédictions qu'en local, sans rien recréer à la main. Le conteneur
`backend` attend ensuite que MariaDB soit prête, crée les tables manquantes s'il y en a, puis importe
automatiquement la documentation du chatbot (`scripts/seed_documentation.py`, rejoué à chaque
démarrage sans dupliquer).

**Générer/rafraîchir `db/init/01-ocp_maintenance.sql`** (XAMPP MySQL démarré, depuis la racine du repo) :
```bash
mysqldump -u root ocp_maintenance --add-drop-table --routines --triggers --result-file=db/init/01-ocp_maintenance.sql
```
Ce fichier reste **local, jamais poussé sur Git** (données réelles + mots de passe hachés — voir
`.gitignore`). Sans lui, `docker compose up` démarre quand même, juste avec une base vide : crée alors
le premier admin à la main :
```bash
docker compose exec backend python -c "
from database import SessionLocal
from models.user import User, RoleEnum
from auth.hashing import hash_password

db = SessionLocal()
admin = User(nom='Admin', email='admin@ocp.com', hashed_password=hash_password('change-moi'), role=RoleEnum.admin)
db.add(admin)
db.commit()
print('Admin créé :', admin.email)
db.close()
"
```

⚠️ Le script SQL dans `db/init/` ne s'exécute **que sur un volume `db_data` tout neuf** (comportement
standard de l'image MariaDB) — si tu as déjà lancé `docker compose up` avant d'ajouter ce fichier, il
faut repartir de zéro une fois avec `docker compose down -v` puis relancer `docker compose up -d`.

### Commandes utiles

```bash
docker compose logs -f backend   # suivre les logs (utile au premier démarrage)
docker compose down              # arrêter (garde les données de la base, volume db_data)
docker compose down -v           # arrêter et effacer aussi la base (repart de zéro, réimporte db/init/*.sql s'il existe)
```

### Ce que fait chaque fichier

| Fichier | Rôle |
|---|---|
| `docker-compose.yml` | Orchestration des 3 services (`db`, `backend`, `frontend`) |
| `backend/Dockerfile` | Image Python 3.11 + dépendances (`requirements.txt`) |
| `backend/docker-entrypoint.sh` | Attend la base, crée les tables, importe la doc, lance uvicorn |
| `frontend/Dockerfile` | Build Vite (multi-stage) puis sert les fichiers statiques via nginx |
| `frontend/nginx.conf` | Config nginx minimale (fallback SPA vers `index.html`) |
| `.env.example` (racine) | Mot de passe root MariaDB pour docker-compose uniquement |
| `db/init/*.sql` | Export de la base locale (`mysqldump`), auto-importé au premier démarrage — local, non versionné |

`VITE_API_URL` est figée dans le bundle frontend **au moment du build** (Vite ne lit pas les
variables d'environnement au runtime) — si tu changes le port publié du backend, il faut relancer
`docker compose up -d --build frontend`.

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

## Assistant Maintenance (chatbot)

Assistant conversationnel intégré (widget flottant, en bas à droite de l'app), qui répond aux
questions sur l'état du parc en s'appuyant **uniquement** sur des outils qui interrogent les
vrais services de l'application — jamais de donnée inventée, jamais de text-to-SQL libre.

### Architecture

```
backend/chatbot/
├── system_prompt.md        # prompt système — éditable sans toucher au code
├── prompt_loader.py         # charge system_prompt.md (mis en cache)
├── llm_client.py              # boucle agent <-> outils, streaming Groq (SDK officiel groq)
├── rate_limiter.py              # limite de requêtes par utilisateur, en mémoire
├── demo_questions.md              # 15 questions de test + résultats vérifiés
├── tools/
│   ├── base.py                      # registre d'outils : nom, schéma Pydantic, rôles autorisés
│   ├── schema_utils.py                # Pydantic -> schéma JSON "function calling" (OpenAI/Groq)
│   ├── read_tools.py                    # les 7 outils de lecture (Phase 1)
│   └── doc_tools.py                       # search_documentation (Phase 2)
└── rag/
    ├── bm25.py                      # BM25 Okapi en mémoire, sans dépendance externe
    └── corpus.py                      # construit le corpus depuis la table `documentation`

backend/scripts/seed_documentation.py  # importe PhosphateOverview.jsx dans la table `documentation`

backend/services/chat_service.py   # orchestration : persistance, RBAC, audit, SSE
backend/routes/chat.py               # POST /api/chat (SSE) + CRUD conversations + feedback
backend/models/chat.py                 # ChatConversation, ChatMessage, ChatToolAuditLog

frontend/src/components/chat/        # widget flottant + cartes riches (machine, alertes, capteur)
frontend/src/hooks/useChatStream.js    # état de la conversation + parsing du flux SSE
frontend/src/services/chatService.js     # fetch streaming (EventSource ne gère pas les headers auth)
frontend/src/context/ChatPageContext.jsx   # "contexte de page" (ex: machine_id ouverte)
```

### LLM utilisé

**Groq** (API compatible OpenAI, SDK officiel `groq`), palier gratuit, sans couche d'abstraction
multi-fournisseurs. Gemini a été abandonné : le compte Google utilisé bloquait tous les modèles
en `403 PERMISSION_DENIED: Your project has been denied access`, y compris avec une clé regénérée
sur un nouveau projet — un blocage compte, pas un bug de code, mais bloquant pour tester quoi que
ce soit en conditions réelles.

Modèle retenu : **`openai/gpt-oss-20b`** — vérifié sur [console.groq.com/docs/models](https://console.groq.com/docs/models)
pour son support du tool calling (`groq/compound` et `groq/compound-mini` ne le supportent **pas** :
`400 'tool calling' is not supported with this model`). `openai/gpt-oss-120b` fonctionne aussi et
peut être plus fiable sur des questions complexes multi-outils, mais consomme le quota gratuit
beaucoup plus vite.

Function calling **manuel** (aucune auto-invocation côté SDK) : c'est `llm_client.py` qui décide
d'exécuter chaque outil, pas le SDK — nécessaire pour appliquer le RBAC et journaliser chaque appel
avant de renvoyer le résultat au modèle. Les tool calls streamés peuvent arriver fragmentés sur
plusieurs chunks (norme OpenAI) : `llm_client.py` les accumule par index avant de les exécuter.

**Bug réel rencontré et corrigé en testant en conditions réelles** : `openai/gpt-oss-20b` envoie
explicitement `null` pour un paramètre optionnel non renseigné plutôt que de l'omettre. Groq valide
strictement les arguments générés contre le schéma JSON de l'outil **côté serveur, en cours de
streaming** — un `type: "string"` sans null, ou un `enum` sans `null` dans sa liste, faisait donc
échouer l'appel (`Tool call validation failed`). Corrigé dans `schema_utils.py` : les champs
optionnels acceptent maintenant `null` à la fois dans `type` et dans `enum`. Les erreurs de ce type
sont mappées vers un code `model_tool_error` avec un message clair dans le chat plutôt que de
planter le flux SSE.

### Outils disponibles

**Phase 1 — lecture seule (données machines) :**

| Outil | Rôles | Description |
|---|---|---|
| `list_machines` | tous | Liste les machines, filtre par type/état |
| `get_machine_status` | tous | État complet d'une machine + dernière prédiction |
| `get_sensor_history` | tous | Historique d'un capteur sur une période |
| `get_active_alerts` | tous | Alertes de l'utilisateur courant (jamais celles des autres) |
| `get_fleet_summary` | tous | Mêmes indicateurs que le Dashboard |
| `explain_prediction` | tous | Importance des variables + écart à la normale (pas du SHAP exact) |
| `simulate_prediction` | tous | Simulation "what-if" — n'écrit jamais en base |

**Phase 2 — documentation technique :**

| Outil | Rôles | Description |
|---|---|---|
| `search_documentation` | tous | Recherche BM25 dans la documentation technique, avec citation systématique (source + section) |

### Phase 2 : search_documentation (RAG)

Source de documentation unique pour l'instant : le contenu de
`frontend/src/components/PhosphateOverview.jsx` (processus d'extraction/valorisation en 11 étapes,
machines et équipements, indicateurs de rendement RHn/HTP/HM/HNA, organisation pannel/échantillon/niveau).
`rapport_stage_ocp.pdf` a été lu et évalué mais **n'est pas indexé** : c'est un rapport de stage
académique (historique du groupe, diagrammes UML déjà couverts par ce README, méthodologie ML) sans
contenu opérationnel supplémentaire pour les équipes de maintenance.

`scripts/seed_documentation.py` importe ce contenu, section par section, dans la table `documentation`
existante (jusque-là inutilisée par le chatbot — seulement exposée via CRUD `/documentation`). Rejouable
sans dupliquer (les lignes importées sont préfixées `PhosphateOverview : ` et remplacées à chaque
exécution) :

```bash
cd backend
python scripts/seed_documentation.py
```

**Recherche : BM25 en mémoire, pas d'embeddings.** La base est MySQL/MariaDB (pas PostgreSQL — l'option
FTS PostgreSQL du brief initial n'était donc pas disponible), et le corpus est minuscule (14 sections).
Un index BM25 Okapi pur Python (`chatbot/rag/bm25.py`, aucune dépendance externe), reconstruit à chaque
appel à coût négligeable, est donc largement suffisant et reste toujours synchronisé avec la table
`documentation` — sans embeddings ni cache à invalider.

`search_documentation(query, top_k=3)` renvoie, pour chaque passage trouvé, sa **source** et sa
**section** exactes (ex. `PhosphateOverview.jsx — 1.2 Foration`) : le system prompt impose de toujours
citer ces deux champs, et de dire clairement "information non disponible" plutôt que de répondre à
partir de connaissances générales quand aucun résultat n'est pertinent (vérifié en conditions réelles :
une question sur une procédure de sécurité hors périmètre déclenche bien ce refus, avec redirection
vers le manuel officiel et le responsable maintenance — voir `demo_questions.md`).

### Ajouter un nouvel outil

1. Dans `backend/chatbot/tools/read_tools.py` (ou un nouveau fichier importé par `tools/__init__.py`) :
   définir un schéma Pydantic pour les paramètres, une fonction `handler(db, current_user, params) -> dict`
   qui réutilise un service existant (jamais de requête SQL directe dans l'outil), puis l'enregistrer :
   ```python
   register_tool(
       name="mon_outil",
       description="Description claire — c'est ce que le LLM lit pour décider quand l'appeler.",
       params_model=MonSchema,
       allowed_roles=["admin", "maintenance"],  # ou ["admin"] seul
   )(mon_handler)
   ```
2. C'est tout — le RBAC, la validation Pydantic, l'audit (`chat_tool_audit_log`) et l'exposition au
   modèle sont automatiques via le registre (`chatbot/tools/base.py`).
3. Pour un outil d'écriture (Phase 3), passer `requires_confirmation=True` — le frontend doit alors
   afficher les boutons Confirmer/Annuler avant exécution réelle.

### Tests

```bash
cd backend
pytest tests/ -v          # 55 tests : outils (dont search_documentation), BM25, RBAC, audit,
                            # endpoint /api/chat (LLM mocké), rate limit, adaptateur Groq

cd ../frontend
npm run test               # composants du widget de chat (ChatMessage, ChatWidget, DocSearchResults)
```

Les 15 questions de `chatbot/demo_questions.md` ont été exécutées en conditions réelles (vraie base
MySQL, vrai appel Groq) — 15/15 réussies après correction du bug de schéma ci-dessus. Trois questions
supplémentaires ciblant `search_documentation` ont aussi été vérifiées en conditions réelles (citation
correcte de la source/section, et refus honnête sur une question de sécurité hors périmètre) — voir la
section "Phase 2" du même fichier.

---

## Rôles utilisateurs

| Rôle | Droits |
|---|---|
| `admin` | CRUD complet (machines, utilisateurs, documentation), consulte tout, accède Statistiques, seul rôle pouvant supprimer un rapport |
| `maintenance` | Consulte machines, lance des prédictions, consulte historique/rapports/documentation, gère son propre profil, reçoit les alertes |

---

## Documentation API

Générée automatiquement par FastAPI (Swagger/OpenAPI) : http://localhost:8000/docs

Principaux groupes d'endpoints : `/auth`, `/machines`, `/predictions`, `/reports`, `/notifications`, `/dashboard`, `/statistics`, `/documentation`, `/users`, `/tasks`, `/api/chat`.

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

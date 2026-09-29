import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import Base, engine
import models
from routes import auth, machines, predictions, notifications, reports, documentation, dashboard, users, statistics, tasks, chat, bigdata_analytics
import chatbot.tools  # enregistre les outils de l'assistant IA (TOOL_REGISTRY) au démarrage
from fastapi.staticfiles import StaticFiles

INTERVALLE_NETTOYAGE_SECONDES = 3600


async def _nettoyage_periodique():
    """Purge horaire des vieilles données (voir services/retention_service.py)."""
    from database import SessionLocal
    from services.retention_service import purger_donnees_anciennes

    def _executer():
        db = SessionLocal()
        try:
            purger_donnees_anciennes(db)
        finally:
            db.close()

    while True:
        try:
            await asyncio.to_thread(_executer)
        except Exception as exc:  # le nettoyage ne doit jamais arrêter l'API
            logging.getLogger("uvicorn.error").warning(f"Nettoyage périodique en échec : {exc}")
        await asyncio.sleep(INTERVALLE_NETTOYAGE_SECONDES)


@asynccontextmanager
async def lifespan(app: FastAPI):
    tache = asyncio.create_task(_nettoyage_periodique())
    yield
    tache.cancel()


app = FastAPI(title="OCP Maintenance Prédictive API", lifespan=lifespan)
app.mount("/static", StaticFiles(directory="static"), name="static")


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    # Autorise aussi les liens partagés via VS Code devtunnels (ex: https://xxxx-5173.uks1.devtunnels.ms)
    allow_origin_regex=r"https://.*\.devtunnels\.ms",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)

app.include_router(auth.router)
app.include_router(machines.router)
app.include_router(predictions.router)
app.include_router(notifications.router)
app.include_router(reports.router)
app.include_router(documentation.router)
app.include_router(dashboard.router)
app.include_router(users.router)
app.include_router(statistics.router)
app.include_router(tasks.router)
app.include_router(chat.router)
app.include_router(bigdata_analytics.router)

@app.get("/")
def root():
    return {"message": "OCP Maintenance Prédictive API is running"}

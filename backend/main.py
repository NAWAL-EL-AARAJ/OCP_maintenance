from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import Base, engine
import models
from routes import auth, machines, predictions, notifications, reports, documentation, dashboard, users, statistics, tasks, chat
import chatbot.tools  # enregistre les outils de l'assistant IA (TOOL_REGISTRY) au démarrage
from fastapi.staticfiles import StaticFiles

app = FastAPI(title="OCP Maintenance Prédictive API")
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

@app.get("/")
def root():
    return {"message": "OCP Maintenance Prédictive API is running"}

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import Base, engine
import models
from routes import auth, machines, predictions, notifications, reports, documentation, dashboard, users, statistics
from fastapi.staticfiles import StaticFiles

app = FastAPI(title="OCP Maintenance Prédictive API")
app.mount("/static", StaticFiles(directory="static"), name="static")


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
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

@app.get("/")
def root():
    return {"message": "OCP Maintenance Prédictive API is running"}
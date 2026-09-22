from pydantic import BaseModel
from datetime import datetime, date
from typing import Optional


class TaskCreate(BaseModel):
    machine_id: int
    description: str
    priorite: str = "normale"  # "basse" | "normale" | "haute"
    due_date: Optional[date] = None


class TaskUpdate(BaseModel):
    description: Optional[str] = None
    priorite: Optional[str] = None
    statut: Optional[str] = None  # "à faire" | "en cours" | "terminée"
    due_date: Optional[date] = None


class TaskOut(BaseModel):
    id: int
    machine_id: int
    machine_nom: Optional[str] = None
    machine_numero: Optional[str] = None
    created_by_id: int
    created_by_nom: Optional[str] = None
    description: str
    priorite: str
    statut: str
    due_date: Optional[date] = None
    created_at: datetime

    class Config:
        from_attributes = True

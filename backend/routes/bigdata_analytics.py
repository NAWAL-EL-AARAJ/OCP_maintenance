from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from auth.dependencies import require_role
from database import get_db
from models.user import User
from services import bigdata_analytics_service

router = APIRouter(prefix="/api/analytics/bigdata", tags=["Big Data Analytics"])


@router.get("/summary")
def get_bigdata_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin"]))
):
    """Synthèse de la couche Gold (MinIO), avec les noms des machines.
    Renvoie {"available": false, "message": ...} si le job Spark batch n'a pas encore tourné."""
    return bigdata_analytics_service.get_gold_summary(db)

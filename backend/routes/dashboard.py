from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from schemas.dashboard import DashboardSummary, DashboardStats
from services import dashboard_service
from auth.dependencies import require_role
from models.user import User

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("/summary", response_model=DashboardSummary)
def get_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"]))
):
    return dashboard_service.get_summary(db)

@router.get("/stats", response_model=DashboardStats)
def get_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"]))
):
    return dashboard_service.get_stats(db)
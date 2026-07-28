from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from schemas.statistics import StatisticsOut
from services import statistics_service
from auth.dependencies import require_role
from models.user import User

router = APIRouter(prefix="/statistics", tags=["Statistics"])

@router.get("/", response_model=StatisticsOut)
def get_statistics(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin"]))
):
    return statistics_service.get_statistics(db)

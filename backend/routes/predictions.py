from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Optional, List

from database import get_db
from schemas.prediction import PredictionCreate, PredictionOut
from services import prediction_service
from services.machine_service import get_machine_by_id
from auth.dependencies import require_role
from models.user import User

router = APIRouter(prefix="/predictions", tags=["Predictions"])

@router.post("/", response_model=PredictionOut, status_code=status.HTTP_201_CREATED)
async def create_prediction(
    data: PredictionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"]))
):
    machine = get_machine_by_id(db, data.machine_id)
    if not machine:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Machine non trouvée")

    return await prediction_service.create_prediction(db, data, current_user.id)

@router.get("/", response_model=List[PredictionOut])
def list_predictions(
    machine_id: Optional[int] = None,
    etat: Optional[str] = None,
    mois: Optional[str] = None,
    annee: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"]))
):
    return prediction_service.get_predictions(db, machine_id, etat, mois, annee)

@router.get("/{prediction_id}", response_model=PredictionOut)
def get_prediction(
    prediction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"]))
):
    prediction = prediction_service.get_prediction_by_id(db, prediction_id)
    if not prediction:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prédiction non trouvée")
    return prediction
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List
import os

from database import get_db
from schemas.report import ReportOut
from services import report_service
from auth.dependencies import require_role
from models.user import User

router = APIRouter(prefix="/reports", tags=["Reports"])

@router.get("/", response_model=List[ReportOut])
def list_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"]))
):
    return report_service.get_reports(db)

@router.get("/{report_id}/download")
def download_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"]))
):
    report = report_service.get_report_by_id(db, report_id)
    if not report or not os.path.exists(report.fichier_path):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Rapport non trouvé")
    return FileResponse(report.fichier_path, media_type="application/pdf", filename=os.path.basename(report.fichier_path))
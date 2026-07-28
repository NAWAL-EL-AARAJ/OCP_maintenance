from sqlalchemy.orm import Session
import os
from models.report import Report
from models.prediction import Prediction
from models.machine import Machine
from models.user import User
from reports.pdf_generator import generate_prediction_report

def create_report_for_prediction(db: Session, prediction: Prediction) -> Report:
    machine = db.query(Machine).filter(Machine.id == prediction.machine_id).first()
    user = db.query(User).filter(User.id == prediction.user_id).first()

    filepath = generate_prediction_report(prediction, machine, user)

    report = Report(prediction_id=prediction.id, fichier_path=filepath)
    db.add(report)
    db.commit()
    db.refresh(report)
    return report

def get_reports(db: Session):
    return db.query(Report).order_by(Report.created_at.desc()).all()

def get_report_by_id(db: Session, report_id: int):
    return db.query(Report).filter(Report.id == report_id).first()

def update_report_name(db: Session, report_id: int, nom: str):
    report = get_report_by_id(db, report_id)
    if not report:
        return None
    report.nom = nom
    db.commit()
    db.refresh(report)
    return report

def delete_report(db: Session, report_id: int):
    report = get_report_by_id(db, report_id)
    if not report:
        return None
    if os.path.exists(report.fichier_path):
        os.remove(report.fichier_path)
    db.delete(report)
    db.commit()
    return report
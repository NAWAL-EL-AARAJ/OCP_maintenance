from sqlalchemy.orm import Session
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
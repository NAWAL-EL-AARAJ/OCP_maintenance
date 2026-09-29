from datetime import date, timedelta

from sqlalchemy.orm import Session
from models.task import MaintenanceTask, PrioriteEnum, StatutTacheEnum
from models.machine import Machine
from models.prediction import Prediction
from models.user import User
from schemas.task import TaskCreate, TaskUpdate


def _enrich(db: Session, task: MaintenanceTask) -> dict:
    machine = db.query(Machine).filter(Machine.id == task.machine_id).first()
    author = db.query(User).filter(User.id == task.created_by_id).first()
    prediction = (
        db.query(Prediction).filter(Prediction.id == task.prediction_id).first()
        if task.prediction_id else None
    )
    return {
        "id": task.id,
        "machine_id": task.machine_id,
        "machine_nom": machine.nom if machine else None,
        "machine_numero": machine.numero if machine else None,
        "created_by_id": task.created_by_id,
        "created_by_nom": author.nom if author else None,
        "description": task.description,
        "priorite": task.priorite.value if hasattr(task.priorite, "value") else task.priorite,
        "statut": task.statut.value if hasattr(task.statut, "value") else task.statut,
        "due_date": task.due_date,
        "created_at": task.created_at,
        "prediction_id": task.prediction_id,
        "prediction_etat": _valeur(prediction.etat) if prediction else None,
        "auto": bool(task.auto),
    }


def _valeur(v):
    return v.value if hasattr(v, "value") else v


def get_tasks(db: Session, machine_id: int = None, statut: str = None):
    query = db.query(MaintenanceTask)
    if machine_id:
        query = query.filter(MaintenanceTask.machine_id == machine_id)
    if statut:
        query = query.filter(MaintenanceTask.statut == statut)
    tasks = query.order_by(MaintenanceTask.created_at.desc()).all()
    return [_enrich(db, t) for t in tasks]


def get_task_by_id(db: Session, task_id: int):
    task = db.query(MaintenanceTask).filter(MaintenanceTask.id == task_id).first()
    return _enrich(db, task) if task else None


def create_task(db: Session, data: TaskCreate, created_by_id: int):
    if data.prediction_id is not None:
        prediction = db.query(Prediction).filter(Prediction.id == data.prediction_id).first()
        if not prediction:
            raise ValueError("Prédiction liée introuvable")
        if prediction.machine_id != data.machine_id:
            raise ValueError("La prédiction liée ne concerne pas cette machine")
    task = MaintenanceTask(
        machine_id=data.machine_id,
        created_by_id=created_by_id,
        description=data.description,
        priorite=data.priorite,
        due_date=data.due_date,
        prediction_id=data.prediction_id,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return _enrich(db, task)


def update_task(db: Session, task_id: int, data: TaskUpdate):
    task = db.query(MaintenanceTask).filter(MaintenanceTask.id == task_id).first()
    if not task:
        return None
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(task, key, value)
    db.commit()
    db.refresh(task)
    return _enrich(db, task)


def delete_task(db: Session, task_id: int):
    task = db.query(MaintenanceTask).filter(MaintenanceTask.id == task_id).first()
    if not task:
        return None
    db.delete(task)
    db.commit()
    return task



def create_auto_task_for_critical(db: Session, prediction: Prediction, machine, user_id: int, result: dict):
    """Crée une tâche haute priorité quand une machine passe en état Critique.

    Anti-doublon : si la machine a déjà une tâche automatique non terminée, on n'en crée
    pas de nouvelle. Une seule intervention reste ouverte tant que l'équipe ne l'a pas close.
    Retourne la tâche créée, ou None si une tâche ouverte existait déjà.
    """
    deja_ouverte = (
        db.query(MaintenanceTask)
        .filter(
            MaintenanceTask.machine_id == prediction.machine_id,
            MaintenanceTask.auto.is_(True),
            MaintenanceTask.statut != StatutTacheEnum.terminee,
        )
        .first()
    )
    if deja_ouverte:
        return None

    description = (
        f"Intervention urgente : passage en état Critique "
        f"(confiance {round(result['probabilite'] * 100)} %). "
        f"Mesures : température {prediction.temperature} °C, vibration {prediction.vibration} mm/s, "
        f"pression {prediction.pression} bar. {result['recommandations']}"
    )
    task = MaintenanceTask(
        machine_id=prediction.machine_id,
        created_by_id=user_id,
        description=description,
        priorite=PrioriteEnum.haute,
        statut=StatutTacheEnum.a_faire,
        due_date=date.today() + timedelta(days=1),
        prediction_id=prediction.id,
        auto=True,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return task

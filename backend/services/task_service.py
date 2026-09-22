from sqlalchemy.orm import Session
from models.task import MaintenanceTask
from models.machine import Machine
from models.user import User
from schemas.task import TaskCreate, TaskUpdate


def _enrich(db: Session, task: MaintenanceTask) -> dict:
    machine = db.query(Machine).filter(Machine.id == task.machine_id).first()
    author = db.query(User).filter(User.id == task.created_by_id).first()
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
    }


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
    task = MaintenanceTask(
        machine_id=data.machine_id,
        created_by_id=created_by_id,
        description=data.description,
        priorite=data.priorite,
        due_date=data.due_date,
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

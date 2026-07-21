from sqlalchemy.orm import Session
from models.machine import Machine
from schemas.machine import MachineCreate, MachineUpdate

def get_machines(db: Session, etat: str = None, type: str = None, site: str = None):
    query = db.query(Machine)
    if etat:
        query = query.filter(Machine.etat == etat)
    if type:
        query = query.filter(Machine.type == type)
    if site:
        query = query.filter(Machine.site == site)
    return query.all()

def get_machine_by_id(db: Session, machine_id: int):
    return db.query(Machine).filter(Machine.id == machine_id).first()

def create_machine(db: Session, machine_data: MachineCreate):
    machine = Machine(**machine_data.model_dump())
    db.add(machine)
    db.commit()
    db.refresh(machine)
    return machine

def update_machine(db: Session, machine_id: int, machine_data: MachineUpdate):
    machine = get_machine_by_id(db, machine_id)
    if not machine:
        return None
    for key, value in machine_data.model_dump(exclude_unset=True).items():
        setattr(machine, key, value)
    db.commit()
    db.refresh(machine)
    return machine

def delete_machine(db: Session, machine_id: int):
    machine = get_machine_by_id(db, machine_id)
    if not machine:
        return None
    db.delete(machine)
    db.commit()
    return machine
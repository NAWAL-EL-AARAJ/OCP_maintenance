from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Optional, List

from database import get_db
from schemas.machine import MachineCreate, MachineUpdate, MachineOut
from services import machine_service
from auth.dependencies import require_role
from models.user import User

router = APIRouter(prefix="/machines", tags=["Machines"])

@router.get("/", response_model=List[MachineOut])
def list_machines(
    etat: Optional[str] = None,
    type: Optional[str] = None,
    site: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"]))
):
    return machine_service.get_machines(db, etat, type, site)

@router.get("/{machine_id}", response_model=MachineOut)
def get_machine(
    machine_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"]))
):
    machine = machine_service.get_machine_by_id(db, machine_id)
    if not machine:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Machine non trouvée")
    return machine

@router.post("/", response_model=MachineOut, status_code=status.HTTP_201_CREATED)
def create_machine(
    machine_data: MachineCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin"]))
):
    return machine_service.create_machine(db, machine_data)

@router.put("/{machine_id}", response_model=MachineOut)
def update_machine(
    machine_id: int,
    machine_data: MachineUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin"]))
):
    machine = machine_service.update_machine(db, machine_id, machine_data)
    if not machine:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Machine non trouvée")
    return machine

@router.delete("/{machine_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_machine(
    machine_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin"]))
):
    machine = machine_service.delete_machine(db, machine_id)
    if not machine:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Machine non trouvée")
    return None
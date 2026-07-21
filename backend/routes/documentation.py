from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from schemas.documentation import DocumentationCreate, DocumentationUpdate, DocumentationOut
from services import documentation_service
from auth.dependencies import require_role
from models.user import User

router = APIRouter(prefix="/documentation", tags=["Documentation"])

@router.get("/", response_model=List[DocumentationOut])
def list_documentation(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"]))
):
    return documentation_service.get_all(db)

@router.get("/{doc_id}", response_model=DocumentationOut)
def get_documentation(
    doc_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "maintenance"]))
):
    doc = documentation_service.get_by_id(db, doc_id)
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Rubrique non trouvée")
    return doc

@router.post("/", response_model=DocumentationOut, status_code=status.HTTP_201_CREATED)
def create_documentation(
    data: DocumentationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin"]))
):
    return documentation_service.create(db, data)

@router.put("/{doc_id}", response_model=DocumentationOut)
def update_documentation(
    doc_id: int,
    data: DocumentationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin"]))
):
    doc = documentation_service.update(db, doc_id, data)
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Rubrique non trouvée")
    return doc

@router.delete("/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_documentation(
    doc_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin"]))
):
    doc = documentation_service.delete(db, doc_id)
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Rubrique non trouvée")
    return None
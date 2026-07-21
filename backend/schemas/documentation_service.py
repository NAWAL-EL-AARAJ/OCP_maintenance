from sqlalchemy.orm import Session
from models.documentation import Documentation
from schemas.documentation import DocumentationCreate, DocumentationUpdate

def get_all(db: Session):
    return db.query(Documentation).all()

def get_by_id(db: Session, doc_id: int):
    return db.query(Documentation).filter(Documentation.id == doc_id).first()

def create(db: Session, data: DocumentationCreate):
    doc = Documentation(**data.model_dump())
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return doc

def update(db: Session, doc_id: int, data: DocumentationUpdate):
    doc = get_by_id(db, doc_id)
    if not doc:
        return None
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(doc, key, value)
    db.commit()
    db.refresh(doc)
    return doc

def delete(db: Session, doc_id: int):
    doc = get_by_id(db, doc_id)
    if not doc:
        return None
    db.delete(doc)
    db.commit()
    return doc
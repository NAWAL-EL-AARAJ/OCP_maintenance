from pydantic import BaseModel
from typing import Optional

class DocumentationBase(BaseModel):
    titre: str
    description: str
    machines_utilisees: Optional[str] = None
    image_url: Optional[str] = None
    recommandations: Optional[str] = None

class DocumentationCreate(DocumentationBase):
    pass

class DocumentationUpdate(BaseModel):
    titre: Optional[str] = None
    description: Optional[str] = None
    machines_utilisees: Optional[str] = None
    image_url: Optional[str] = None
    recommandations: Optional[str] = None

class DocumentationOut(DocumentationBase):
    id: int

    class Config:
        from_attributes = True
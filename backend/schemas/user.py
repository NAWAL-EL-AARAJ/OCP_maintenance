from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

class UserBase(BaseModel):
    nom: str
    email: EmailStr
    role: str

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    nom: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[str] = None

class UserOut(UserBase):
    # En sortie, on renvoie l'email tel qu'il est en base, sans revalidation stricte :
    # le compte système simulateur@ocp.local (domaine réservé) faisait échouer
    # toute la liste des utilisateurs. La validation reste active à la création/modification.
    email: str
    id: int
    photo: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class ProfileUpdate(BaseModel):
    nom: Optional[str] = None
    photo: Optional[str] = None

class PasswordUpdate(BaseModel):
    old_password: str
    new_password: str

class ProfileUpdate(BaseModel):
    nom: Optional[str] = None
    email: Optional[EmailStr] = None
    photo: Optional[str] = None
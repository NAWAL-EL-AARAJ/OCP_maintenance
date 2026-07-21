from sqlalchemy.orm import Session
from models.user import User
from auth.hashing import verify_password

def authenticate_user(db: Session, email: str, password: str) -> User | None:
    user = db.query(User).filter(User.email == email).first()
    if not user:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user

from models.user import User
from schemas.user import UserCreate, UserUpdate
from auth.hashing import hash_password, verify_password
from sqlalchemy.exc import IntegrityError
from fastapi import HTTPException, status

def get_all_users(db: Session):
    return db.query(User).all()

def get_user_by_id(db: Session, user_id: int):
    return db.query(User).filter(User.id == user_id).first()

def create_user(db: Session, data: UserCreate):
    user = User(
        nom=data.nom,
        email=data.email,
        hashed_password=hash_password(data.password),
        role=data.role,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cet email est déjà utilisé")
    db.refresh(user)
    return user

def update_user(db: Session, user_id: int, data: UserUpdate):
    user = get_user_by_id(db, user_id)
    if not user:
        return None
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(user, key, value)
    db.commit()
    db.refresh(user)
    return user

def delete_user(db: Session, user_id: int):
    user = get_user_by_id(db, user_id)
    if not user:
        return None
    db.delete(user)
    db.commit()
    return user

def update_profile(db: Session, user: User, nom: str = None, email: str = None, photo: str = None):
    if nom is not None:
        user.nom = nom
    if email is not None:
        user.email = email
    if photo is not None:
        user.photo = photo
    db.commit()
    db.refresh(user)
    return user

def update_password(db: Session, user: User, old_password: str, new_password: str):
    if not verify_password(old_password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Ancien mot de passe incorrect")
    user.hashed_password = hash_password(new_password)
    db.commit()
    return user
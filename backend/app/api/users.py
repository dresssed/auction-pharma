from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.security import create_access_token
from app.models.user import User
from app.schemas.auth import TokenResponse
from app.schemas.user import UserCreate, UserRead
from app.services.rating_service import RatingService
from app.services.user_service import authenticate_user, register_user, approve_supplier_service, get_pending_suppliers, \
    reject_supplier_service
from app.core.permissions import require_roles

router = APIRouter(prefix="/users", tags=["Users"])


@router.post("/register", response_model=UserRead)
def create_user_endpoint(user_in: UserCreate, db: Session = Depends(get_db)):
    try:
        return register_user(db, user_in)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/login", response_model=TokenResponse)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    user = authenticate_user(db, form_data.username, form_data.password)

    if not user:
        raise HTTPException(status_code=401, detail="Неверный email или пароль")

    token = create_access_token({"sub": user.email})
    return {"access_token": token, "token_type": "bearer"}


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "email": current_user.email,
        "role": current_user.role,
        "is_verified": current_user.is_verified,
        "is_rejected": current_user.is_rejected,
    }

@router.get("/supplier-only")
def supplier_only(current_user: User = Depends(require_roles("supplier"))):
    return {
        "message": "Доступ разрешён поставщику",
        "user_id": current_user.id,
        "role": current_user.role,
    }


@router.get("/buyer-only")
def buyer_only(current_user: User = Depends(require_roles("buyer"))):
    return {
        "message": "Доступ разрешён покупателю",
        "user_id": current_user.id,
        "role": current_user.role,
    }


@router.get("/admin-only")
def admin_only(current_user: User = Depends(require_roles("admin"))):
    return {
        "message": "Доступ разрешён администратору",
        "user_id": current_user.id,
        "role": current_user.role,
    }

@router.get("/users/{user_id}/rating")
def get_user_rating(
    user_id: int,
    db: Session = Depends(get_db),
):
    return RatingService.get_user_rating(db, user_id)

@router.get("/suppliers/pending")
def get_pending_suppliers_endpoint(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return get_pending_suppliers(db, current_user)


@router.patch("/suppliers/{supplier_id}/approve")
def approve_supplier_endpoint(
    supplier_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return approve_supplier_service(db, supplier_id, current_user)

@router.patch("/suppliers/{supplier_id}/reject")
def reject_supplier_endpoint(
    supplier_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return reject_supplier_service(db, supplier_id, current_user)
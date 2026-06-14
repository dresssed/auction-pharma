from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.core.security import hash_password, verify_password
from app.repositories.user_repository import create_user, get_user_by_email, approve_supplier, get_unverified_suppliers, \
    reject_supplier
from app.schemas.user import UserCreate


def register_user(db: Session, user_in: UserCreate):
    existing_user = get_user_by_email(db, user_in.email)
    if existing_user:
        raise ValueError("Пользователь с таким email уже существует")

    user_data = user_in.model_dump()
    raw_password = user_data.pop("password")
    user_data["password_hash"] = hash_password(raw_password)

    return create_user(db, user_data)


def authenticate_user(db: Session, email: str, password: str):
    user = get_user_by_email(db, email)
    if not user:
        return None

    if not verify_password(password, user.password_hash):
        return None

    return user

def get_pending_suppliers(db: Session, current_user):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admin can view pending suppliers",
        )

    return get_unverified_suppliers(db)


def approve_supplier_service(db: Session, supplier_id: int, current_user):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admin can approve suppliers",
        )

    supplier = approve_supplier(db, supplier_id)

    if not supplier:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Supplier not found",
        )

    if supplier.role != "supplier":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is not a supplier",
        )

    db.commit()
    db.refresh(supplier)

    return supplier

def reject_supplier_service(db: Session, supplier_id: int, current_user):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admin can reject suppliers",
        )

    supplier = reject_supplier(db, supplier_id)

    if not supplier:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Supplier not found",
        )

    if supplier.role != "supplier":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is not a supplier",
        )

    db.commit()
    db.refresh(supplier)

    return supplier
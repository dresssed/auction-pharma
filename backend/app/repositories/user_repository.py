from sqlalchemy.orm import Session

from app.models.user import User

class UserRepository:

    @staticmethod
    def get_by_id(db, user_id: int):
        return db.query(User).filter(User.id == user_id).first()

    @staticmethod
    def update_rating(db, user_id: int, rating: float):
        user = db.query(User).filter(User.id == user_id).first()

        if not user:
            return None

        user.rating = rating
        db.flush()

        return user

def get_user_by_email(db: Session, email: str) -> User | None:
    return db.query(User).filter(User.email == email).first()


def create_user(db: Session, user_data: dict) -> User:
    user = User(**user_data)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

def get_unverified_suppliers(db: Session):
    return (
        db.query(User)
        .filter(
            User.role == "supplier",
            User.is_verified == False,
            User.is_rejected == False,
        )
        .order_by(User.created_at.desc())
        .all()
    )


def approve_supplier(db: Session, supplier_id: int):
    supplier = db.query(User).filter(User.id == supplier_id).first()

    if not supplier:
        return None

    supplier.is_verified = True
    supplier.is_rejected = False
    db.flush()

    return supplier

def reject_supplier(db: Session, supplier_id: int):
    supplier = db.query(User).filter(User.id == supplier_id).first()

    if not supplier:
        return None

    supplier.is_verified = False
    supplier.is_rejected = True

    return supplier
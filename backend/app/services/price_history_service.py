from sqlalchemy.orm import Session

from app.repositories.price_history_repository import (
    get_price_history,
    get_price_history_by_product,
)


def list_price_history_service(db: Session):
    return get_price_history(db)


def list_price_history_by_product_service(db: Session, product_id: int):
    return get_price_history_by_product(db, product_id)
from sqlalchemy.orm import Session

from app.repositories.product_repository import (
    create_product,
    get_product_by_cas,
    get_product_by_id,
    get_products,
)
from app.schemas.product import ProductCreate


def create_product_service(db: Session, product_in: ProductCreate):
    existing_product = get_product_by_cas(db, product_in.cas_number)
    if existing_product:
        raise ValueError("Товар с таким CAS-номером уже существует")

    product_data = product_in.model_dump()
    return create_product(db, product_data)


def list_products_service(db: Session):
    return get_products(db)


def get_product_service(db: Session, product_id: int):
    product = get_product_by_id(db, product_id)
    if not product:
        raise ValueError("Товар не найден")
    return product
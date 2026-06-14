from sqlalchemy.orm import Session

from app.models.product import Product


def get_product_by_id(db: Session, product_id: int) -> Product | None:
    return db.query(Product).filter(Product.id == product_id).first()


def get_product_by_cas(db: Session, cas_number: str) -> Product | None:
    return db.query(Product).filter(Product.cas_number == cas_number).first()


def get_products(db: Session) -> list[Product]:
    return db.query(Product).order_by(Product.id.asc()).all()


def create_product(db: Session, product_data: dict) -> Product:
    product = Product(**product_data)
    db.add(product)
    db.commit()
    db.refresh(product)
    return product
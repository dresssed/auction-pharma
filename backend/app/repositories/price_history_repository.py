from sqlalchemy.orm import Session

from app.models.price_history import PriceHistory

def create_price_history(db: Session, history_data: dict) -> PriceHistory:
    history = PriceHistory(**history_data)
    db.add(history)
    db.flush()
    db.refresh(history)
    return history

def get_price_history(db: Session) -> list[PriceHistory]:
    return db.query(PriceHistory).order_by(PriceHistory.id.desc()).all()


def get_price_history_by_product(db: Session, product_id: int) -> list[PriceHistory]:
    return (
        db.query(PriceHistory)
        .filter(PriceHistory.product_id == product_id)
        .order_by(PriceHistory.price_date.desc())
        .all()
    )
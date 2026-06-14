from sqlalchemy.orm import Session, joinedload

from app.models.bid import Bid


def create_bid(db: Session, bid_data: dict) -> Bid:
    bid = Bid(**bid_data)
    db.add(bid)
    db.commit()
    db.refresh(bid)
    return bid


def get_bid_by_id(db: Session, bid_id: int) -> Bid | None:
    return db.query(Bid).filter(Bid.id == bid_id).first()


def get_bids(db: Session) -> list[Bid]:
    return db.query(Bid).order_by(Bid.id.desc()).all()


def get_user_bids(db: Session, user_id: int) -> list[Bid]:
    return (
        db.query(Bid)
        .options(joinedload(Bid.product))
        .filter(Bid.user_id == user_id)
        .order_by(Bid.id.desc())
        .all()
    )

def get_active_bids(db: Session) -> list[Bid]:
    return db.query(Bid).filter(Bid.status == "active").order_by(Bid.id.desc()).all()


def get_matching_sell_bids(db: Session, product_id: int) -> list[Bid]:
    return (
        db.query(Bid)
        .options(joinedload(Bid.user))
        .filter(
            Bid.product_id == product_id,
            Bid.bid_type == "sell",
            Bid.status.in_(["active", "partially_filled"]),
        )
        .order_by(Bid.price_per_unit.asc(), Bid.created_at.asc())
        .all()
    )


def get_matching_buy_bids(db: Session, product_id: int) -> list[Bid]:
    return (
        db.query(Bid)
        .options(joinedload(Bid.user))
        .filter(
            Bid.product_id == product_id,
            Bid.bid_type == "buy",
            Bid.status.in_(["active", "partially_filled"]),
        )
        .order_by(Bid.price_per_unit.desc(), Bid.created_at.asc())
        .all()
    )

def get_order_book_buy(db: Session, product_id: int) -> list[Bid]:
    return (
        db.query(Bid)
        .filter(
            Bid.product_id == product_id,
            Bid.bid_type == "buy",
            Bid.status.in_(["active", "partially_filled"]),
        )
        .order_by(Bid.price_per_unit.desc(), Bid.created_at.asc())
        .all()
    )


def get_order_book_sell(db: Session, product_id: int) -> list[Bid]:
    return (
        db.query(Bid)
        .filter(
            Bid.product_id == product_id,
            Bid.bid_type == "sell",
            Bid.status.in_(["active", "partially_filled"]),
        )
        .order_by(Bid.price_per_unit.asc(), Bid.created_at.asc())
        .all()
    )
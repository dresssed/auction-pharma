from sqlalchemy.orm import Session, aliased
from sqlalchemy import or_

from app.models.match import Match
from app.models.bid import Bid
from app.models.user import User
from app.models.product import Product

class MatchRepository:

    @staticmethod
    def get_by_id(db, match_id: int):
        return db.query(Match).filter(Match.id == match_id).first()

def create_match(db: Session, match_data: dict) -> Match:
    match = Match(**match_data)
    db.add(match)
    db.flush()        # важно — без commit здесь
    db.refresh(match)
    return match

def get_matches(db: Session) -> list[Match]:
    return db.query(Match).order_by(Match.id.desc()).all()


def get_match_by_id(db: Session, match_id: int) -> Match | None:
    return db.query(Match).filter(Match.id == match_id).first()


def get_matches_by_product(db: Session, product_id: int) -> list[Match]:
    return (
        db.query(Match)
        .filter(Match.product_id == product_id)
        .order_by(Match.id.desc())
        .all()
    )


def get_matches_by_bid(db: Session, bid_id: int) -> list[Match]:
    return (
        db.query(Match)
        .filter((Match.buy_bid_id == bid_id) | (Match.sell_bid_id == bid_id))
        .order_by(Match.id.desc())
        .all()
    )

def get_matches_by_user(db: Session, user_id: int):
    buy_bid = aliased(Bid)
    sell_bid = aliased(Bid)

    buyer = aliased(User)
    supplier = aliased(User)

    return (
        db.query(
            Match,

            Product.name_ru.label("product_name"),

            buy_bid.remaining_quantity.label("buy_remaining_quantity"),
            sell_bid.remaining_quantity.label("sell_remaining_quantity"),

            buyer.id.label("buyer_id"),
            buyer.email.label("buyer_email"),
            buyer.company_name.label("buyer_company_name"),
            buyer.phone.label("buyer_phone"),

            supplier.id.label("supplier_id"),
            supplier.email.label("supplier_email"),
            supplier.company_name.label("supplier_company_name"),
            supplier.phone.label("supplier_phone"),
        )
        .join(buy_bid, Match.buy_bid_id == buy_bid.id)
        .join(sell_bid, Match.sell_bid_id == sell_bid.id)
        .join(Product, Match.product_id == Product.id)
        .join(buyer, buy_bid.user_id == buyer.id)
        .join(supplier, sell_bid.user_id == supplier.id)
        .filter(
            or_(
                buy_bid.user_id == user_id,
                sell_bid.user_id == user_id,
            )
        )
        .order_by(Match.matched_at.desc())
        .all()
    )
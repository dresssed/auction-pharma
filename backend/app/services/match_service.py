from sqlalchemy.orm import Session
from app.models.match import MatchStatus
from app.repositories.match_repository import (
    get_match_by_id,
    get_matches,
    get_matches_by_bid,
    get_matches_by_product,
    get_matches_by_user,
)


def list_matches_service(db: Session):
    return get_matches(db)


def get_match_service(db: Session, match_id: int):
    match = get_match_by_id(db, match_id)
    if not match:
        raise ValueError("Сделка не найдена")
    return match


def list_matches_by_product_service(db: Session, product_id: int):
    return get_matches_by_product(db, product_id)


def list_matches_by_bid_service(db: Session, bid_id: int):
    return get_matches_by_bid(db, bid_id)

def list_matches_by_user_service(db: Session, user_id: int):
    rows = get_matches_by_user(db, user_id)

    result = []

    for row in rows:
        match = row.Match

        result.append({
            "id": match.id,
            "buy_bid_id": match.buy_bid_id,
            "sell_bid_id": match.sell_bid_id,
            "product_id": match.product_id,
            "product_name": row.product_name,

            "price": match.price,
            "quantity": match.quantity,
            "total_amount": match.price * match.quantity,
            "spread": match.spread,

            "status": match.status,
            "matched_at": match.matched_at,

            "buy_remaining_quantity": row.buy_remaining_quantity,
            "sell_remaining_quantity": row.sell_remaining_quantity,

            "buyer": {
                "id": row.buyer_id,
                "email": row.buyer_email,
                "company_name": row.buyer_company_name,
                "phone": row.buyer_phone,
            },

            "supplier": {
                "id": row.supplier_id,
                "email": row.supplier_email,
                "company_name": row.supplier_company_name,
                "phone": row.supplier_phone,
            },
        })

    return result

def pay_match_service(db: Session, match_id: int, user_id: int):
    match = get_match_by_id(db, match_id)

    if not match:
        raise ValueError("Сделка не найдена")

    if match.buy_bid.user_id != user_id:
        raise ValueError("Оплатить сделку может только покупатель")

    if match.status != MatchStatus.pending:
        raise ValueError("Эту сделку нельзя оплатить")

    match.status = MatchStatus.completed
    db.commit()
    db.refresh(match)

    return match
from collections import defaultdict
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime, timezone, timedelta

from app.models import Bid
from app.repositories.bid_repository import (
    create_bid,
    get_active_bids,
    get_bid_by_id,
    get_bids,
    get_order_book_buy,
    get_order_book_sell,
    get_user_bids,
)
from app.repositories.product_repository import get_product_by_id
from app.schemas.bid import BidCreate


def create_bid_service(db, current_user, bid_in: BidCreate):
    product = get_product_by_id(db, bid_in.product_id)
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Товар не найден",
        )

    if bid_in.bid_type == "sell":
        if current_user.role != "supplier":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Только поставщик может создавать заявки на продажу",
            )

        if not current_user.is_verified:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Поставщик должен быть одобрен администратором перед публикацией заявки",
            )

    if bid_in.bid_type == "buy":
        if current_user.role != "buyer":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Только покупатель может создавать заявки на покупку",
            )

    bid_data = bid_in.model_dump()
    bid_data["user_id"] = current_user.id
    bid_data["status"] = "active"
    bid_data["remaining_quantity"] = bid_in.quantity
    bid_data["expiration_date"] = (
            datetime.now(timezone.utc) + timedelta(days=30)
    )

    return create_bid(db, bid_data)

def get_bid_service(db, bid_id: int):
    bid = get_bid_by_id(db, bid_id)
    if not bid:
        raise ValueError("Заявка не найдена")
    return bid


def list_bids_service(db):
    return get_bids(db)


def list_active_bids_service(db):
    return get_active_bids(db)


def list_user_bids_service(db, user_id: int):
    bids = get_user_bids(db, user_id)

    for bid in bids:
        if bid.product:
            bid.product_name = bid.product.name_ru

    return bids


def _aggregate_bids(bids, reverse: bool):
    grouped = defaultdict(float)

    for bid in bids:
        grouped[float(bid.price_per_unit)] += float(bid.remaining_quantity)

    sorted_levels = sorted(grouped.items(), key=lambda x: x[0], reverse=reverse)

    result = []
    cumulative = 0.0

    for price, qty in sorted_levels:
        cumulative += qty
        result.append(
            {
                "price": price,
                "total_quantity": qty,
                "cumulative_quantity": cumulative,
            }
        )

    return result


def get_order_book_service(db, product_id: int):
    buy_bids = get_order_book_buy(db, product_id)
    sell_bids = get_order_book_sell(db, product_id)

    buy = _aggregate_bids(buy_bids, reverse=True)
    sell = _aggregate_bids(sell_bids, reverse=False)

    best_bid = buy[0]["price"] if buy else None
    best_ask = sell[0]["price"] if sell else None
    spread = round(best_ask - best_bid, 2) if best_bid is not None and best_ask is not None else None

    return {
        "product_id": product_id,
        "best_bid": best_bid,
        "best_ask": best_ask,
        "spread": spread,
        "buy": buy,
        "sell": sell,
    }

def cancel_bid_service(db: Session, bid_id: int, current_user):
    bid = db.query(Bid).filter(Bid.id == bid_id).first()

    if not bid:
        raise HTTPException(status_code=404, detail="Bid not found")

    if bid.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can cancel only your own bids")

    if bid.status != "active":
        raise HTTPException(status_code=400, detail="Only active bids can be cancelled")

    bid.status = "cancelled"

    db.commit()
    db.refresh(bid)

    return bid
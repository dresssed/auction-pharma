from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.bid import Bid
from app.repositories.bid_repository import (
    get_bid_by_id,
    get_matching_buy_bids,
    get_matching_sell_bids,
)
from app.repositories.match_repository import create_match
from app.repositories.price_history_repository import create_price_history


def _update_bid_status(bid: Bid) -> None:
    if bid.remaining_quantity == 0:
        bid.status = "filled"
    elif bid.remaining_quantity < bid.quantity:
        bid.status = "partially_filled"
    else:
        bid.status = "active"


def _is_price_compatible(buy_bid: Bid, sell_bid: Bid) -> bool:
    return buy_bid.price_per_unit >= sell_bid.price_per_unit

def _calculate_supplier_score(sell_bid: Bid) -> float:
    supplier_rating = sell_bid.user.rating or 0.0
    price = float(sell_bid.price_per_unit)

    return supplier_rating * 0.3 + (1 / price) * 0.7

def _create_trade(db: Session, buy_bid: Bid, sell_bid: Bid):
    trade_quantity = min(buy_bid.remaining_quantity, sell_bid.remaining_quantity)
    trade_price = buy_bid.price_per_unit
    spread = (buy_bid.price_per_unit - sell_bid.price_per_unit) * trade_quantity

    match = create_match(
        db,
        {
            "buy_bid_id": buy_bid.id,
            "sell_bid_id": sell_bid.id,
            "product_id": buy_bid.product_id,
            "price": trade_price,
            "quantity": trade_quantity,
            "spread": spread,
        },
    )

    buy_bid.remaining_quantity -= trade_quantity
    sell_bid.remaining_quantity -= trade_quantity

    _update_bid_status(buy_bid)
    _update_bid_status(sell_bid)

    create_price_history(
        db,
        {
            "product_id": buy_bid.product_id,
            "price_date": datetime.now(timezone.utc),
            "avg_price": trade_price,
            "min_price": trade_price,
            "max_price": trade_price,
            "transactions_count": 1,
        },
    )

    return match


def run_matching_for_bid(db: Session, bid_id: int):
    bid = get_bid_by_id(db, bid_id)
    if not bid:
        raise ValueError("Заявка не найдена")

    matches = []

    if bid.remaining_quantity <= 0:
        return matches

    if bid.bid_type == "buy":
        sell_bids = get_matching_sell_bids(db, bid.product_id)

        sell_bids = sorted(
            sell_bids,
            key=_calculate_supplier_score,
            reverse=True,
        )

        for sell_bid in sell_bids:
            if bid.remaining_quantity == 0:
                break

            if sell_bid.id == bid.id:
                continue

            if sell_bid.remaining_quantity <= 0:
                continue

            if not _is_price_compatible(bid, sell_bid):
                continue

            match = _create_trade(db, bid, sell_bid)
            matches.append(match)

    elif bid.bid_type == "sell":
        buy_bids = get_matching_buy_bids(db, bid.product_id)

        for buy_bid in buy_bids:
            if bid.remaining_quantity == 0:
                break

            if buy_bid.id == bid.id:
                continue

            if buy_bid.remaining_quantity <= 0:
                continue

            if not _is_price_compatible(buy_bid, bid):
                continue

            match = _create_trade(db, buy_bid, bid)
            matches.append(match)

    db.commit()
    return matches

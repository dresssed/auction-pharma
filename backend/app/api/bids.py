from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.repositories.bid_repository import get_order_book_buy, get_order_book_sell
from app.schemas.bid import BidCreate, BidRead
from app.services.bid_service import (
    create_bid_service,
    get_bid_service,
    list_active_bids_service,
    list_bids_service,
    list_user_bids_service,
    get_order_book_service, cancel_bid_service
)
from app.services.matching_engine import run_matching_for_bid
from app.schemas.order_book import OrderBookRead
from app.services.bid_service import get_order_book_service
router = APIRouter(prefix="/bids", tags=["Bids"])

@router.post("", response_model=BidRead)
def create_bid_endpoint(
    bid_in: BidCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if bid_in.bid_type == "buy" and current_user.role not in ["buyer", "admin"]:
        raise HTTPException(status_code=403, detail="Создавать заявки на покупку может buyer или admin")

    if bid_in.bid_type == "sell" and current_user.role not in ["supplier", "admin"]:
        raise HTTPException(status_code=403, detail="Создавать заявки на продажу может supplier или admin")

    try:
        bid = create_bid_service(db, current_user, bid_in)
        run_matching_for_bid(db, bid.id)
        db.refresh(bid)
        return bid
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("", response_model=list[BidRead])
def list_bids_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_bids_service(db)


@router.get("/active", response_model=list[BidRead])
def list_active_bids_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_active_bids_service(db)


@router.get("/my", response_model=list[BidRead])
def list_my_bids_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_user_bids_service(db, current_user.id)


@router.get("/{bid_id}", response_model=BidRead)
def get_bid_endpoint(
    bid_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_bid_service(db, bid_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.post("/{bid_id}/match")
def match_bid(
    bid_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        matches = run_matching_for_bid(db, bid_id)
        return {
            "matches_created": len(matches)
        }
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.get("/order-book/{product_id}", response_model=OrderBookRead)
def get_order_book_endpoint(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_order_book_service(db, product_id)

@router.patch("/{bid_id}/cancel")
def cancel_bid_endpoint(
    bid_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return cancel_bid_service(db, bid_id, current_user)
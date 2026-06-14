from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.match import MatchRead, MatchMyRead
from app.services.match_service import (
    get_match_service,
    list_matches_by_bid_service,
    list_matches_by_product_service,
    list_matches_service, list_matches_by_user_service, pay_match_service,
)

router = APIRouter(prefix="/matches", tags=["Matches"])


@router.get("", response_model=list[MatchRead])
def list_matches_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_matches_service(db)

@router.get("/my", response_model=list[MatchMyRead])
def list_my_matches_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_matches_by_user_service(db, current_user.id)

@router.get("/{match_id}", response_model=MatchRead)
def get_match_endpoint(
    match_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_match_service(db, match_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.get("/product/{product_id}", response_model=list[MatchRead])
def list_matches_by_product_endpoint(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_matches_by_product_service(db, product_id)


@router.get("/bid/{bid_id}", response_model=list[MatchRead])
def list_matches_by_bid_endpoint(
    bid_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_matches_by_bid_service(db, bid_id)

@router.post("/{match_id}/pay", response_model=MatchRead)
def pay_match_endpoint(
    match_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return pay_match_service(db, match_id, current_user.id)



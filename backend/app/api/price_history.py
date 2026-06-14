from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.price_history import PriceHistoryRead
from app.services.price_history_service import (
    list_price_history_by_product_service,
    list_price_history_service,
)

router = APIRouter(prefix="/price-history", tags=["Price History"])


@router.get("", response_model=list[PriceHistoryRead])
def list_price_history_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_price_history_service(db)


@router.get("/product/{product_id}", response_model=list[PriceHistoryRead])
def list_price_history_by_product_endpoint(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_price_history_by_product_service(db, product_id)
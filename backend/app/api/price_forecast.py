from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.price_forecast import PriceForecastResponse
from app.services.price_forecast_service import (
    NotEnoughPriceDataException,
    get_product_price_forecast_service,
)

router = APIRouter(
    prefix="/products",
    tags=["Price Forecast"],
)


@router.get(
    "/{product_id}/price-forecast",
    response_model=PriceForecastResponse,
)
def get_product_price_forecast_endpoint(
    product_id: int,
    horizon_days: int = Query(30, ge=1, le=90),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_product_price_forecast_service(
            db=db,
            product_id=product_id,
            horizon_days=horizon_days,
        )

    except NotEnoughPriceDataException as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        )
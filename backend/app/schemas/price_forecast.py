from datetime import date
from decimal import Decimal

from pydantic import BaseModel


class PriceForecastPoint(BaseModel):
    forecast_date: date
    predicted_price: Decimal


class PriceForecastResponse(BaseModel):
    product_id: int
    model_name: str = "holt_winters"
    horizon_days: int
    mape: Decimal | None
    historical_points_count: int
    forecast: list[PriceForecastPoint]
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel


class PriceHistoryRead(BaseModel):
    id: int
    product_id: int
    price_date: datetime
    avg_price: Decimal
    min_price: Decimal
    max_price: Decimal
    transactions_count: int

    class Config:
        from_attributes = True
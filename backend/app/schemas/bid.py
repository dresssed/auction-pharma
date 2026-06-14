from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class BidCreate(BaseModel):
    product_id: int
    bid_type: str = Field(pattern="^(buy|sell)$")
    price_per_unit: Decimal = Field(gt=0)
    quantity: Decimal = Field(gt=0)

    expiration_date: datetime | None = None
    required_quality_standard: str | None = None
    required_storage_conditions: str | None = None
    min_supplier_rating: int | None = None


class BidRead(BaseModel):
    id: int
    user_id: int
    product_id: int
    product_name: str | None = None
    bid_type: str
    status: str

    price_per_unit: Decimal
    quantity: Decimal
    remaining_quantity: Decimal

    expiration_date: datetime | None = None
    required_quality_standard: str | None = None
    required_storage_conditions: str | None = None
    min_supplier_rating: int | None = None

    class Config:
        from_attributes = True
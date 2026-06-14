from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel
from app.models.match import MatchStatus

class MatchRead(BaseModel):
    id: int
    buy_bid_id: int
    sell_bid_id: int
    product_id: int
    product_name: str | None = None
    price: Decimal
    quantity: Decimal
    spread: Decimal | None = None
    matched_at: datetime
    status: str

    class Config:
        from_attributes = True


class Counterparty(BaseModel):
    id: int
    email: str


class MatchMy(BaseModel):
    id: int
    product_id: int
    product_name: str
    quantity: Decimal
    price: Decimal
    status: str
    role: str
    counterparty: Counterparty
    matched_at: datetime

class MatchUserInfo(BaseModel):
    id: int
    email: str
    company_name: str | None = None
    phone: str | None = None


class MatchMyRead(BaseModel):
    id: int
    buy_bid_id: int
    sell_bid_id: int
    product_id: int
    product_name: str | None = None

    price: Decimal
    quantity: Decimal
    total_amount: Decimal
    spread: Decimal | None = None

    status: MatchStatus
    matched_at: datetime

    buy_remaining_quantity: Decimal | None = None
    sell_remaining_quantity: Decimal | None = None

    buyer: MatchUserInfo
    supplier: MatchUserInfo
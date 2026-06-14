from pydantic import BaseModel


class OrderBookLevel(BaseModel):
    price: float
    total_quantity: float
    cumulative_quantity: float


class OrderBookRead(BaseModel):
    product_id: int
    best_bid: float | None = None
    best_ask: float | None = None
    spread: float | None = None
    buy: list[OrderBookLevel]
    sell: list[OrderBookLevel]
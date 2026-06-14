from datetime import datetime
from pydantic import BaseModel, Field


class RatingCreate(BaseModel):
    match_id: int
    stars: int = Field(..., ge=1, le=5)


class RatingRead(BaseModel):
    id: int
    supplier_id: int
    buyer_id: int
    match_id: int
    stars: int
    created_at: datetime

    class Config:
        from_attributes = True
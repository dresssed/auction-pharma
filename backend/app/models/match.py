from sqlalchemy import Column, DateTime, ForeignKey, Integer, Numeric, func, Enum
import enum
from app.core.database import Base
from sqlalchemy.orm import relationship

class MatchStatus(str, enum.Enum):
    pending = "pending"
    paid = "paid"
    completed = "completed"
    rated = "rated"
    cancelled = "cancelled"

class Match(Base):
    __tablename__ = "matches"

    id = Column(Integer, primary_key=True, index=True)

    buy_bid_id = Column(Integer, ForeignKey("bids.id"), nullable=False, index=True)
    sell_bid_id = Column(Integer, ForeignKey("bids.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)

    price = Column(Numeric(12, 2), nullable=False)
    quantity = Column(Numeric(12, 3), nullable=False)
    spread = Column(Numeric(12, 2), nullable=True)

    matched_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    status = Column(
        Enum(MatchStatus),
        default=MatchStatus.pending,
        nullable=False,
    )
    buy_bid = relationship(
        "Bid",
        foreign_keys=[buy_bid_id],
    )

    sell_bid = relationship(
        "Bid",
        foreign_keys=[sell_bid_id],
    )

    product = relationship("Product")

from sqlalchemy import Column, Integer, ForeignKey, DateTime, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class Rating(Base):
    __tablename__ = "ratings"

    id = Column(Integer, primary_key=True, index=True)

    supplier_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    buyer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    match_id = Column(Integer, ForeignKey("matches.id"), nullable=False)

    stars = Column(Integer, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    supplier = relationship(
        "User",
        foreign_keys=[supplier_id],
        back_populates="received_ratings"
    )

    buyer = relationship(
        "User",
        foreign_keys=[buyer_id],
        back_populates="given_ratings"
    )
    match = relationship("Match")

    __table_args__ = (
        UniqueConstraint("buyer_id", "match_id", name="uq_buyer_match_rating"),
    )
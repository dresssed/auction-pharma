from sqlalchemy import Column, DateTime, ForeignKey, Integer, Numeric, String, func
from sqlalchemy.orm import relationship

from app.core.database import Base


class Bid(Base):
    __tablename__ = "bids"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)

    bid_type = Column(String, nullable=False, index=True)  # buy / sell
    status = Column(String, nullable=False, default="active", index=True)

    quantity = Column(Numeric(12, 3), nullable=False)
    price_per_unit = Column(Numeric(12, 2), nullable=False)
    expiration_date = Column(DateTime(timezone=True), nullable=True)
    remaining_quantity = Column(Numeric(12, 3), nullable=False)

    required_quality_standard = Column(String, nullable=True)
    required_storage_conditions = Column(String, nullable=True)
    min_supplier_rating = Column(Integer, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    user = relationship("User")
    product = relationship("Product")
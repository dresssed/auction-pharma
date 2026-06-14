from sqlalchemy import Column, DateTime, ForeignKey, Integer, Numeric

from app.core.database import Base


class PriceHistory(Base):
    __tablename__ = "price_history"

    id = Column(Integer, primary_key=True, index=True)

    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)

    price_date = Column(DateTime(timezone=True), nullable=False)

    avg_price = Column(Numeric(12, 2), nullable=False)
    min_price = Column(Numeric(12, 2), nullable=False)
    max_price = Column(Numeric(12, 2), nullable=False)

    transactions_count = Column(Integer, nullable=False)
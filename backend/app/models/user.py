import enum

from sqlalchemy import Boolean, Column, DateTime, Enum, Integer, String, Float, func
from sqlalchemy.orm import relationship
from app.core.database import Base

class UserRole(str, enum.Enum):
    buyer = "buyer"
    supplier = "supplier"
    admin = "admin"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    role = Column(Enum(UserRole), nullable=False, index=True)
    full_name = Column(String, nullable=False)
    company_name = Column(String, nullable=False)
    inn = Column(String(12), nullable=False, index=True)
    phone = Column(String(20), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    is_verified = Column(Boolean, default=False, nullable=False)
    is_rejected = Column(Boolean, default=False, nullable=False)
    license_number = Column(String, nullable=True)
    license_expiration_date = Column(DateTime(timezone=True), nullable=True)
    gmp_certified = Column(Boolean, default=False, nullable=False)
    rating = Column(Float, default=1.0, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
    received_ratings = relationship(
        "Rating",
        foreign_keys="[Rating.supplier_id]",
        back_populates="supplier"
    )

    given_ratings = relationship(
        "Rating",
        foreign_keys="[Rating.buyer_id]",
        back_populates="buyer"
    )
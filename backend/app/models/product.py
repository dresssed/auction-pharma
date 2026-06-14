from sqlalchemy import Boolean, Column, DateTime, Integer, String, func

from app.core.database import Base


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    cas_number = Column(String, unique=True, nullable=False, index=True)
    inn_name = Column(String, nullable=False, index=True)
    name_ru = Column(String, nullable=False, index=True)
    name_en = Column(String, nullable=True)
    unit = Column(String, nullable=False, default="kg")
    quality_parameters = Column(String, nullable=True)
    storage_requirements = Column(String, nullable=True)
    pharmacopoeia = Column(String, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
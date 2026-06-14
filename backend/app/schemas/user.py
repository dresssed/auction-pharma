from pydantic import BaseModel, EmailStr, Field
from app.schemas.auth import LoginRequest, TokenResponse
from app.models.user import UserRole
from typing import Optional
from datetime import datetime

class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)

    role: UserRole
    full_name: str

    company_name: str = Field(min_length=2)
    inn: str = Field(min_length=10, max_length=12)

    phone: str | None = None

    gmp_certified: bool = False
    license_number: Optional[str] = None
    license_expiration_date: Optional[datetime] = None

class UserRead(BaseModel):
    id: int
    email: EmailStr
    role: UserRole
    full_name: str
    company_name: str | None = None
    phone: str | None = None
    is_active: bool
    is_verified: bool
    license_number: str | None = None
    gmp_certified: bool

    class Config:
        from_attributes = True
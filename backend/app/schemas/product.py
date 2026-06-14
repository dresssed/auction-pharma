from pydantic import BaseModel, Field


class ProductCreate(BaseModel):
    cas_number: str = Field(min_length=2, max_length=50)
    inn_name: str = Field(min_length=2, max_length=200)
    name_ru: str = Field(min_length=2, max_length=200)
    name_en: str | None = Field(default=None, max_length=200)
    unit: str = Field(default="kg", min_length=1, max_length=20)
    quality_parameters: str | None = Field(default=None, max_length=200)
    storage_requirements: str | None = Field(default=None, max_length=200)
    pharmacopoeia: str | None = Field(default=None, max_length=200)


class ProductRead(BaseModel):
    id: int
    cas_number: str
    inn_name: str
    name_ru: str
    name_en: str | None = None
    unit: str
    quality_standard: str | None = None
    storage_conditions: str | None = None
    pharmacopoeia: str | None = None
    is_active: bool

    class Config:
        from_attributes = True
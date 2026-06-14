from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.dependencies import get_current_user
from app.core.database import get_db
from app.core.permissions import require_roles
from app.models.user import User
from app.schemas.product import ProductCreate, ProductRead
from app.services.product_service import (
    create_product_service,
    get_product_service,
    list_products_service,
)
from app.models.bid import Bid

router = APIRouter(prefix="/products", tags=["Products"])


@router.post("", response_model=ProductRead)
def create_product_endpoint(
    product_in: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Только администратор может добавлять товары",
        )

    try:
        return create_product_service(db, product_in)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
@router.get("", response_model=list[ProductRead])
def list_products_endpoint(
    db: Session = Depends(get_db),
):
    return list_products_service(db)


@router.get("/{product_id}", response_model=ProductRead)
def get_product_endpoint(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "supplier", "buyer")),
):
    try:
        return get_product_service(db, product_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.delete("/{product_id}")
def delete_product_endpoint(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Только администратор может удалять товары",
        )

    product = get_product_service(db, product_id)

    has_bids = (
        db.query(Bid)
        .filter(Bid.product_id == product_id)
        .first()
    )

    if has_bids:
        raise HTTPException(
            status_code=400,
            detail="Нельзя удалить товар, так как по нему уже есть заявки",
        )

    db.delete(product)
    db.commit()

    return {"message": "Товар удален"}
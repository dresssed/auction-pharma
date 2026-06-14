from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_db
from app.schemas.rating import RatingCreate, RatingRead
from app.services.rating_service import RatingService
from app.core.dependencies import get_current_user

router = APIRouter(prefix="/ratings", tags=["Ratings"])


@router.post("/", response_model=RatingRead)
def create_rating(
    rating_data: RatingCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return RatingService.create_rating(
        db=db,
        rating_data=rating_data,
        current_user=current_user,
    )

@router.get("/supplier/{supplier_id}", response_model=list[RatingRead])
def get_supplier_ratings(
    supplier_id: int,
    db: Session = Depends(get_db),
):
    return RatingService.get_supplier_ratings(
        db=db,
        supplier_id=supplier_id,
    )

@router.get("/users/{user_id}/rating")
def get_user_rating(
    user_id: int,
    db: Session = Depends(get_db),
):
    return RatingService.get_user_rating(
        db=db,
        user_id=user_id,
    )
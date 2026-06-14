from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.match import MatchStatus
from app.repositories.rating_repository import RatingRepository
from app.repositories.match_repository import MatchRepository
from app.repositories.user_repository import UserRepository
from app.schemas.rating import RatingCreate

from datetime import datetime, timezone, timedelta


class RatingService:

    @staticmethod
    def create_rating(
        db: Session,
        rating_data: RatingCreate,
        current_user,
    ):
        if current_user.role != "buyer":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only buyers can rate suppliers",
            )

        match = MatchRepository.get_by_id(
            db,
            rating_data.match_id
        )

        if not match:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Match not found",
            )

        # Можно оценивать только свою сделку
        if match.buy_bid.user_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can rate only your own matches",
            )

        supplier_id = match.sell_bid.user_id

        if supplier_id == current_user.id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You cannot rate yourself",
            )

        existing_rating = (
            RatingRepository.get_rating_by_buyer_and_match(
                db=db,
                buyer_id=current_user.id,
                match_id=match.id,
            )
        )

        # Если рейтинг уже существует —
        # синхронизируем статус сделки
        if existing_rating:

            if match.status != MatchStatus.rated:
                match.status = MatchStatus.rated
                db.commit()

            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This match has already been rated",
            )

        # Оценивать можно только completed
        if match.status != MatchStatus.completed:
            raise HTTPException(
                status_code=400,
                detail="You can rate only completed matches"
            )

        now = datetime.now(timezone.utc)

        rated_deadline = (
            match.matched_at + timedelta(days=7)
        )

        if now > rated_deadline:
            raise HTTPException(
                status_code=400,
                detail="Rating period has expired"
            )

        # Создаем рейтинг
        rating = RatingRepository.create_rating(
            db=db,
            supplier_id=supplier_id,
            buyer_id=current_user.id,
            match_id=match.id,
            stars=rating_data.stars,
        )

        # ВАЖНО:
        # переводим сделку в rated
        match.status = MatchStatus.rated

        # Пересчитываем средний рейтинг поставщика
        average_rating = (
            RatingRepository.get_average_rating_by_supplier(
                db=db,
                supplier_id=supplier_id,
            )
        )

        # Обновляем поле user.rating
        UserRepository.update_rating(
            db=db,
            user_id=supplier_id,
            rating=average_rating,
        )

        db.commit()

        db.refresh(rating)

        return rating

    @staticmethod
    def get_supplier_ratings(
        db: Session,
        supplier_id: int
    ):
        return RatingRepository.get_ratings_by_supplier(
            db=db,
            supplier_id=supplier_id,
        )

    @staticmethod
    def get_user_rating(
        db: Session,
        user_id: int,
    ):
        user = UserRepository.get_by_id(
            db,
            user_id
        )

        if not user:
            raise HTTPException(
                404,
                "User not found"
            )

        return {
            "user_id": user.id,
            "rating": user.rating,
        }
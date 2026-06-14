from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.rating import Rating


class RatingRepository:

    @staticmethod
    def create_rating(
        db: Session,
        supplier_id: int,
        buyer_id: int,
        match_id: int,
        stars: int,
    ) -> Rating:
        rating = Rating(
            supplier_id=supplier_id,
            buyer_id=buyer_id,
            match_id=match_id,
            stars=stars,
        )

        db.add(rating)
        db.flush()
        return rating

    @staticmethod
    def get_ratings_by_supplier(db: Session, supplier_id: int):
        return (
            db.query(Rating)
            .filter(Rating.supplier_id == supplier_id)
            .order_by(Rating.created_at.desc())
            .all()
        )

    @staticmethod
    def get_rating_by_buyer_and_match(
        db: Session,
        buyer_id: int,
        match_id: int,
    ):
        return (
            db.query(Rating)
            .filter(
                Rating.buyer_id == buyer_id,
                Rating.match_id == match_id,
            )
            .first()
        )

    @staticmethod
    def get_average_rating_by_supplier(
        db: Session,
        supplier_id: int,
    ) -> float:
        avg_rating = (
            db.query(func.avg(Rating.stars))
            .filter(Rating.supplier_id == supplier_id)
            .scalar()
        )

        return round(float(avg_rating), 2) if avg_rating else 0.0
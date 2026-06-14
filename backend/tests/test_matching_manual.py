import time
import random
from datetime import datetime, timezone

from app.core.database import SessionLocal
from app.models.product import Product
from app.models.bid import Bid
from app.services.matching_engine import run_matching_for_bid
from app.models.user import User, UserRole
from app.models.match import Match
from app.models.match import Match
from app.models.price_history import PriceHistory
from app.models.rating import Rating

def clear_test_data(db):
    db.query(Rating).delete()
    db.query(PriceHistory).delete()
    db.query(Match).delete()
    db.query(Bid).delete()
    db.query(Product).delete()
    db.query(User).delete()
    db.commit()

def create_user(db, email, role, rating=1.0):
    user = User(
        email=email,
        password_hash="test_hash",
        role=role,
        full_name="Test User",
        company_name="Test Company",
        inn="123456789012",
        is_active=True,
        is_verified=True,
        rating=rating,
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


def create_product(db):
    product = Product(
        cas_number="103-90-2",
        inn_name="Парацетамол",
        name_ru="Парацетамол",
        name_en="Paracetamol",
        unit="kg",
        is_active=True,
    )

    db.add(product)
    db.commit()
    db.refresh(product)

    return product


def create_bid(db, user_id, product_id, bid_type, price, quantity):
    bid = Bid(
        user_id=user_id,
        product_id=product_id,
        bid_type=bid_type,
        price_per_unit=price,
        quantity=quantity,
        remaining_quantity=quantity,
        status="active",
        created_at=datetime.now(timezone.utc),
    )
    db.add(bid)
    db.commit()
    db.refresh(bid)
    return bid

def test_full_match():
    db = SessionLocal()
    clear_test_data(db)

    buyer = create_user(db, "buyer@test.ru", UserRole.buyer)
    seller = create_user(db, "seller@test.ru", UserRole.supplier, rating=4.8)
    product = create_product(db)

    buy_bid = create_bid(db, buyer.id, product.id, "buy", 1200, 100)
    create_bid(db, seller.id, product.id, "sell", 1100, 100)

    matches = run_matching_for_bid(db, buy_bid.id)

    db.refresh(buy_bid)

    print("Тест полного совпадения")
    print("Количество сделок:", len(matches))
    print("Остаток заявки покупателя:", buy_bid.remaining_quantity)
    print("Статус заявки покупателя:", buy_bid.status)

    db.close()

def test_partial_fill():
    db = SessionLocal()
    clear_test_data(db)

    buyer = create_user(db, "buyer@test.ru", UserRole.buyer)
    seller1 = create_user(db, "seller1@test.ru", UserRole.supplier, rating=4.8)
    seller2 = create_user(db, "seller2@test.ru", UserRole.supplier, rating=4.5)
    product = create_product(db)

    buy_bid = create_bid(
        db=db,
        user_id=buyer.id,
        product_id=product.id,
        bid_type="buy",
        price=1200,
        quantity=100,
    )

    create_bid(
        db=db,
        user_id=seller1.id,
        product_id=product.id,
        bid_type="sell",
        price=1100,
        quantity=60,
    )

    create_bid(
        db=db,
        user_id=seller2.id,
        product_id=product.id,
        bid_type="sell",
        price=1150,
        quantity=50,
    )

    matches = run_matching_for_bid(db, buy_bid.id)

    db.refresh(buy_bid)

    print("Тест частичного исполнения")
    print("Количество сделок:", len(matches))
    print("Остаток заявки покупателя:", buy_bid.remaining_quantity)
    print("Статус заявки покупателя:", buy_bid.status)

    db.close()

def test_supplier_rating_priority():
    db = SessionLocal()
    clear_test_data(db)

    buyer = create_user(db, "buyer@test.ru", "buyer")
    seller_low = create_user(db, "low@test.ru", "supplier", rating=3.0)
    seller_high = create_user(db, "high@test.ru", "supplier", rating=5.0)
    product = create_product(db)

    buy_bid = create_bid(db, buyer.id, product.id, "buy", 1200, 50)

    low_bid = create_bid(db, seller_low.id, product.id, "sell", 1100, 50)
    high_bid = create_bid(db, seller_high.id, product.id, "sell", 1100, 50)

    matches = run_matching_for_bid(db, buy_bid.id)

    first_match = matches[0]

    print("Тест влияния рейтинга")
    print("ID заявки поставщика с низким рейтингом:", low_bid.id)
    print("ID заявки поставщика с высоким рейтингом:", high_bid.id)
    print("ID выбранной заявки продавца:", first_match.sell_bid_id)

    db.close()

def test_no_match():
    db = SessionLocal()
    clear_test_data(db)

    buyer = create_user(db, "buyer@test.ru", "buyer")
    seller = create_user(db, "seller@test.ru", "supplier", rating=5.0)
    product = create_product(db)

    buy_bid = create_bid(db, buyer.id, product.id, "buy", 1000, 100)
    create_bid(db, seller.id, product.id, "sell", 1200, 100)

    matches = run_matching_for_bid(db, buy_bid.id)

    print("Тест отсутствия совместимых заявок")
    print("Количество сделок:", len(matches))

    db.close()

def test_matching_performance(n=1000):
    db = SessionLocal()
    clear_test_data(db)

    buyer = create_user(db, "buyer@test.ru", "buyer")
    product = create_product(db)

    sellers = []
    for i in range(n):
        sellers.append(
            create_user(
                db,
                f"seller{i}@test.ru",
                "supplier",
                rating=random.uniform(3.0, 5.0),
            )
        )

    buy_bid = create_bid(
        db=db,
        user_id=buyer.id,
        product_id=product.id,
        bid_type="buy",
        price=1300,
        quantity=n * 10,
    )

    for seller in sellers:
        create_bid(
            db=db,
            user_id=seller.id,
            product_id=product.id,
            bid_type="sell",
            price=random.randint(900, 1250),
            quantity=random.randint(5, 20),
        )

    start = time.perf_counter()
    matches = run_matching_for_bid(db, buy_bid.id)
    end = time.perf_counter()

    print(f"Тест производительности: {n} заявок")
    print("Время выполнения:", round(end - start, 4), "сек.")
    print("Количество сделок:", len(matches))

    db.close()

if __name__ == "__main__":
    test_full_match()
    print("-" * 40)

    test_partial_fill()
    print("-" * 40)

    test_supplier_rating_priority()
    print("-" * 40)

    test_no_match()
    print("-" * 40)

    test_matching_performance(100)
    print("-" * 40)

    test_matching_performance(500)
    print("-" * 40)

    test_matching_performance(1000)
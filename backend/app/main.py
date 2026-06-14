from fastapi import FastAPI

from app.api.users import router as users_router
from app.core.database import Base, engine
from app.models import User, Product, Bid, Match, PriceHistory
from app.api.products import router as products_router
from app.api.bids import router as bids_router
from app.api.matches import router as matches_router
from app.api.price_history import router as price_history_router
from app.api import ratings
from app.api import price_forecast
from fastapi.middleware.cors import CORSMiddleware

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Pharma Auction System")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users_router)
app.include_router(products_router)
app.include_router(bids_router)
app.include_router(matches_router)
app.include_router(price_history_router)
app.include_router(ratings.router)
app.include_router(price_forecast.router)
@app.get("/")
def read_root():
    return {"message": "Backend is running"}


@app.get("/health")
def health():
    return {"status": "ok"}
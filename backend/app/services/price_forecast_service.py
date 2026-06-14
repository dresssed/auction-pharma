from datetime import timedelta
from decimal import Decimal

import numpy as np
import pandas as pd
from sqlalchemy.orm import Session
from statsmodels.tsa.holtwinters import ExponentialSmoothing

from app.repositories.price_history_repository import get_price_history_by_product
from app.schemas.price_forecast import PriceForecastPoint, PriceForecastResponse


MIN_POINTS = 10
SEASONAL_PERIODS = 7


class NotEnoughPriceDataException(Exception):
    pass


def calculate_mape(actual: np.ndarray, predicted: np.ndarray) -> float | None:
    mask = actual != 0

    if not mask.any():
        return None

    return float(np.mean(np.abs((actual[mask] - predicted[mask]) / actual[mask])) * 100)


def get_product_price_forecast_service(
    db: Session,
    product_id: int,
    horizon_days: int = 30,
) -> PriceForecastResponse:
    history = get_price_history_by_product(db, product_id)

    if len(history) < MIN_POINTS:
        raise NotEnoughPriceDataException(
            f"Недостаточно данных для прогноза: нужно минимум {MIN_POINTS} точек, найдено {len(history)}"
        )

    df = pd.DataFrame(
        [
            {
                "date": item.price_date,
                "price": float(item.avg_price),
            }
            for item in history
            if item.avg_price is not None
        ]
    )

    df["date"] = pd.to_datetime(df["date"])
    df = df.sort_values("date")
    df = df.set_index("date")

    df = df.asfreq("D")
    df["price"] = df["price"].ffill().bfill()

    if len(df) < MIN_POINTS:
        raise NotEnoughPriceDataException(
            f"После нормализации ряда осталось меньше {MIN_POINTS} точек"
        )

    train_size = int(len(df) * 0.8)
    train = df.iloc[:train_size]
    test = df.iloc[train_size:]

    use_seasonality = len(train) >= SEASONAL_PERIODS * 2

    model = ExponentialSmoothing(
        train["price"],
        trend="add",
        seasonal="add" if use_seasonality else None,
        seasonal_periods=SEASONAL_PERIODS if use_seasonality else None,
        initialization_method="estimated",
    )


    fit = model.fit(optimized=True)

    test_forecast = fit.forecast(len(test))

    mape = calculate_mape(
        actual=test["price"].to_numpy(),
        predicted=test_forecast.to_numpy(),
    )

    use_final_seasonality = len(df) >= SEASONAL_PERIODS * 2

    final_model = ExponentialSmoothing(
        df["price"],
        trend="add",
        seasonal="add" if use_final_seasonality else None,
        seasonal_periods=SEASONAL_PERIODS if use_final_seasonality else None,
        initialization_method="estimated",
    )

    final_fit = final_model.fit(optimized=True)
    forecast_values = final_fit.forecast(horizon_days)

    last_date = df.index.max().date()

    forecast_points = [
        PriceForecastPoint(
            forecast_date=last_date + timedelta(days=index),
            predicted_price=Decimal(str(round(float(value), 2))),
        )
        for index, value in enumerate(forecast_values, start=1)
    ]

    return PriceForecastResponse(
        product_id=product_id,
        model_name="holt_winters",
        horizon_days=horizon_days,
        mape=Decimal(str(round(mape, 4))) if mape is not None else None,
        historical_points_count=len(df),
        forecast=forecast_points,
    )
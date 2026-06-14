import numpy as np
import pandas as pd
from statsmodels.tsa.holtwinters import ExponentialSmoothing
from statsmodels.tsa.stattools import adfuller


# ----------------------------
# 1. Генерация почасовых данных (500 дней × 24 часа = 12 000)
# ----------------------------
def generate_hourly_price_series(days=500):
    np.random.seed(42)
    hours = days * 24
    dates = pd.date_range(start="2024-01-01", periods=hours, freq="h")  # ← было "H", стало "h"

    # Тренд (очень пологий, за 500 дней +200)
    trend = np.linspace(1000, 1200, hours)

    # Сезонность: суточная (24 часа) + недельная (168 часов)
    daily_seasonality = 20 * np.sin(2 * np.pi * np.arange(hours) / 24)
    weekly_seasonality = 30 * np.sin(2 * np.pi * np.arange(hours) / 168)
    seasonality = daily_seasonality + weekly_seasonality

    noise = np.random.normal(0, 10, hours)
    prices = trend + seasonality + noise

    return pd.Series(prices, index=dates)


# ----------------------------
# 2. Генерация ряда
# ----------------------------
series = generate_hourly_price_series(days=500)
print(f"Всего наблюдений: {len(series)}")  # 12 000

# ----------------------------
# 3. Тест Дики-Фуллера
# ----------------------------
print("\n=== Тест Дики-Фуллера ===")
result = adfuller(series, autolag='AIC')
print(f"p-value: {result[1]:.6f}")
if result[1] < 0.05:
    print("→ Ряд НЕ стационарен (тренд есть)")
else:
    print("→ Ряд стационарен (тренда нет)")

# ----------------------------
# 4. Разбиение 80/20
# ----------------------------
train_size = int(len(series) * 0.8)
train = series.iloc[:train_size]
test = series.iloc[train_size:]

print(f"\n=== Размеры выборок (80/20) ===")
print(f"Обучающая (80%): {len(train)}")
print(f"Тестовая (20%): {len(test)}")

# ----------------------------
# 5. Прогноз Хольт-Уинтерсом (сезонность 24 часа)
# ----------------------------
model = ExponentialSmoothing(
    train,
    trend="add",
    seasonal="add",
    seasonal_periods=24,
)
fitted_model = model.fit()
forecast = fitted_model.forecast(len(test))

# ----------------------------
# 6. Наивный прогноз
# ----------------------------
naive_forecast = np.repeat(train.iloc[-1], len(test))


# ----------------------------
# 7. MAPE
# ----------------------------
def calculate_mape(actual, predicted):
    actual = np.array(actual)
    predicted = np.array(predicted)
    return np.mean(np.abs((actual - predicted) / actual)) * 100


mape_hw = calculate_mape(test.values, forecast.values)
mape_naive = calculate_mape(test.values, naive_forecast)

print(f"\n=== Результаты прогнозирования ===")
print(f"MAPE Хольт-Уинтерс: {mape_hw:.2f}%")
print(f"MAPE Наивный метод: {mape_naive:.2f}%")

# ----------------------------
# 8. (Опционально) первые прогнозы
# ----------------------------
print(f"\n=== Первые 3 факта vs прогноз ===")
print("Факт:")
print(test.head(3))
print("\nПрогноз Хольт-Уинтерс:")
print(forecast[:3])
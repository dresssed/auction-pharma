export interface PriceHistoryPoint {
    date: string;
    avg_price: string;
    min_price: string;
    max_price: string;
    trading_volume: string;
    deals_count: number;
}

export interface PriceHistoryDeal {
    matched_at: string;
    price: string;
    quantity: string;
    volume: string;
    status: string;
}

export interface PriceHistoryStats {
    current_price: string | null;
    previous_price: string | null;
    price_change: string | null;
    price_change_percent: string | null;
    avg_price: string | null;
    min_price: string | null;
    max_price: string | null;
    trading_volume: string;
    deals_count: number;
}

export interface ProductPriceHistoryResponse {
    product_id: number;
    period: string;
    stats: PriceHistoryStats;
    points: PriceHistoryPoint[];
    recent_deals: PriceHistoryDeal[];
}

export interface PriceForecastPoint {
    forecast_date: string;
    predicted_price: string;
}

export interface PriceForecastResponse {
    product_id: number;
    model_name: string;
    horizon_days: number;
    mape: string | null;
    historical_points_count: number;
    forecast: PriceForecastPoint[];
}
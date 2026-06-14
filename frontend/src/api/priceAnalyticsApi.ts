import {api} from "./client";

import type {
    ProductPriceHistoryResponse,
    PriceForecastResponse,
} from "../types/priceAnalytics";

export async function getPriceHistory(
    productId: number
): Promise<ProductPriceHistoryResponse> {
    const response = await api.get(
        `/price-history/product/${productId}`
    );

    return response.data;
}

export async function getPriceForecast(
    productId: number,
    horizonDays = 30
): Promise<PriceForecastResponse> {
    const response = await api.get(
        `/products/${productId}/price-forecast`,
        {
            params: {
                horizon_days: horizonDays,
            },
        }
    );

    return response.data;
}
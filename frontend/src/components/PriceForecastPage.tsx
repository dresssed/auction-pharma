import { useEffect, useMemo, useState } from "react";

import {
    Area,
    AreaChart,
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import { getProducts } from "../api/productsApi";
import { getPriceForecast, getPriceHistory } from "../api/priceAnalyticsApi";

import type { PriceForecastResponse } from "../types/priceAnalytics";

import "../styles/PriceForecastPage.css";

type ProductOption = {
    id: number;
    name_ru?: string;
    name?: string;
    title?: string;
};

type RawPriceHistoryItem = {
    id?: number;
    product_id: number;
    price_date: string;
    avg_price: string;
    min_price: string;
    max_price: string;
    transactions_count: number;
};

type HistoryChartPoint = {
    date: string;
    avgPrice: number;
    minPrice: number;
    maxPrice: number;
    transactionsCount: number;
};

function formatMoney(value: string | number | null | undefined) {
    if (value === null || value === undefined || Number.isNaN(Number(value))) {
        return "—";
    }

    return Number(value).toLocaleString("ru-RU", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

function normalizeDate(value: string) {
    return new Date(value).toISOString().slice(0, 10);
}

export function PriceForecastPage() {
    const [products, setProducts] = useState<ProductOption[]>([]);
    const [selectedProductId, setSelectedProductId] = useState<number | null>(
        null
    );

    const [history, setHistory] = useState<RawPriceHistoryItem[]>([]);
    const [forecast, setForecast] = useState<PriceForecastResponse | null>(null);

    const [loadingProducts, setLoadingProducts] = useState(false);
    const [loadingAnalytics, setLoadingAnalytics] = useState(false);
    const [errorText, setErrorText] = useState<string | null>(null);

    useEffect(() => {
        async function loadProducts() {
            setLoadingProducts(true);

            try {
                const data = await getProducts();
                setProducts(data as ProductOption[]);
            } catch (error) {
                console.error(error);
                setErrorText("Не удалось загрузить список товаров");
            } finally {
                setLoadingProducts(false);
            }
        }

        loadProducts();
    }, []);

    useEffect(() => {
        if (!selectedProductId) {
            setHistory([]);
            setForecast(null);
            setErrorText(null);
            return;
        }

        async function loadAnalytics() {
            if (!selectedProductId) return;

            setLoadingAnalytics(true);
            setErrorText(null);

            try {
                const productId = selectedProductId;

                const [historyData, forecastData] = await Promise.all([
                    getPriceHistory(productId),
                    getPriceForecast(productId),
                ]);

                setHistory(Array.isArray(historyData) ? (historyData as RawPriceHistoryItem[]) : []);
                setForecast(forecastData);
            } catch (error) {
                console.error(error);
                setHistory([]);
                setForecast(null);
                setErrorText(
                    "Не удалось загрузить аналитику. Проверьте, что по товару есть история цен."
                );
            } finally {
                setLoadingAnalytics(false);
            }
        }

        loadAnalytics();
    }, [selectedProductId]);

    const selectedProduct = products.find(
        (product) => product.id === selectedProductId
    );

    const aggregatedHistory = useMemo<HistoryChartPoint[]>(() => {
        const grouped = new Map<string, HistoryChartPoint>();

        history.forEach((point) => {
            const date = normalizeDate(point.price_date);

            const avgPrice = Number(point.avg_price);
            const minPrice = Number(point.min_price);
            const maxPrice = Number(point.max_price);
            const transactionsCount = Number(point.transactions_count || 1);

            if (
                Number.isNaN(avgPrice) ||
                Number.isNaN(minPrice) ||
                Number.isNaN(maxPrice)
            ) {
                return;
            }

            const current = grouped.get(date);

            if (!current) {
                grouped.set(date, {
                    date,
                    avgPrice,
                    minPrice,
                    maxPrice,
                    transactionsCount,
                });
                return;
            }

            const totalCount = current.transactionsCount + transactionsCount;

            current.avgPrice =
                (current.avgPrice * current.transactionsCount +
                    avgPrice * transactionsCount) /
                totalCount;

            current.minPrice = Math.min(current.minPrice, minPrice);
            current.maxPrice = Math.max(current.maxPrice, maxPrice);
            current.transactionsCount = totalCount;
        });

        return Array.from(grouped.values()).sort(
            (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
        );
    }, [history]);

    const forecastChartData = useMemo(() => {
        return (
            forecast?.forecast.map((point) => ({
                date: point.forecast_date,
                predictedPrice: Number(point.predicted_price),
            })) ?? []
        );
    }, [forecast]);

    const historyStats = useMemo(() => {
        if (!aggregatedHistory.length) {
            return {
                currentPrice: null,
                avgPrice: null,
                minPrice: null,
                maxPrice: null,
                totalTransactions: 0,
            };
        }

        const avgPrices = aggregatedHistory.map((item) => item.avgPrice);
        const minPrices = aggregatedHistory.map((item) => item.minPrice);
        const maxPrices = aggregatedHistory.map((item) => item.maxPrice);

        const avgPrice =
            avgPrices.reduce((sum, price) => sum + price, 0) / avgPrices.length;

        const totalTransactions = aggregatedHistory.reduce(
            (sum, item) => sum + item.transactionsCount,
            0
        );

        return {
            currentPrice: avgPrices[avgPrices.length - 1],
            avgPrice,
            minPrice: Math.min(...minPrices),
            maxPrice: Math.max(...maxPrices),
            totalTransactions,
        };
    }, [aggregatedHistory]);

    const hasAnalytics = selectedProductId && aggregatedHistory.length > 0;

    return (
        <div className="forecast-page">
            <div className="forecast-header-card">
                <div>
                    <div className="forecast-label">PRICE ANALYTICS</div>

                    <h2>Прогноз цен</h2>

                    <p>
                        Выберите фармацевтическую субстанцию для просмотра истории торгов и
                        прогноза цены по модели Holt-Winters.
                    </p>
                </div>

                <div className="forecast-select-wrapper">
                    <select
                        value={selectedProductId ?? ""}
                        disabled={loadingProducts}
                        onChange={(event) => {
                            const value = event.target.value;
                            setSelectedProductId(value ? Number(value) : null);
                        }}
                    >
                        <option value="">
                            {loadingProducts ? "Загрузка товаров..." : "Выберите товар"}
                        </option>

                        {products.map((product) => (
                            <option key={product.id} value={product.id}>
                                {product.name_ru ||
                                    product.name ||
                                    product.title ||
                                    `Товар #${product.id}`}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {errorText && <div className="forecast-error">{errorText}</div>}

            {loadingAnalytics && (
                <div className="forecast-loading">Загрузка аналитики...</div>
            )}

            {!loadingAnalytics && selectedProductId && !hasAnalytics && !errorText && (
                <div className="forecast-empty">
                    По выбранному товару пока нет достаточной истории цен.
                </div>
            )}

            {!loadingAnalytics && hasAnalytics && (
                <>
                    <div className="analytics-title">
                        {selectedProduct?.name_ru ||
                            selectedProduct?.name ||
                            selectedProduct?.title ||
                            `Товар #${selectedProductId}`}
                    </div>

                    <div className="analytics-stats-grid">
                        <div className="analytics-card">
                            <span>Текущая цена</span>
                            <strong>{formatMoney(historyStats.currentPrice)}</strong>
                        </div>

                        <div className="analytics-card">
                            <span>Средняя цена</span>
                            <strong>{formatMoney(historyStats.avgPrice)}</strong>
                        </div>

                        <div className="analytics-card">
                            <span>MIN / MAX</span>
                            <strong>
                                {formatMoney(historyStats.minPrice)} /{" "}
                                {formatMoney(historyStats.maxPrice)}
                            </strong>
                        </div>

                        <div className="analytics-card">
                            <span>Сделок в истории</span>
                            <strong>{historyStats.totalTransactions}</strong>
                        </div>

                        <div className="analytics-card">
                            <span>MAPE</span>
                            <strong>
                                {forecast?.mape ? `${Number(forecast.mape).toFixed(2)}%` : "—"}
                            </strong>
                        </div>
                    </div>

                    <div className="charts-grid">
                        <div className="chart-card">
                            <div className="chart-title">История цены</div>

                            <ResponsiveContainer width="100%" height={360}>
                                <AreaChart data={aggregatedHistory}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#d1d5db" />
                                    <XAxis dataKey="date" stroke="#64748b" />
                                    <YAxis stroke="#64748b" />
                                    <Tooltip />
                                    <Area
                                        type="monotone"
                                        dataKey="avgPrice"
                                        stroke="#047857"
                                        fill="#10b98133"
                                        strokeWidth={3}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>

                        <div className="chart-card">
                            <div className="chart-title">Прогноз Holt-Winters</div>

                            <ResponsiveContainer width="100%" height={360}>
                                <LineChart data={forecastChartData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#d1d5db" />
                                    <XAxis dataKey="date" stroke="#64748b" />
                                    <YAxis stroke="#64748b" />
                                    <Tooltip />
                                    <Line
                                        type="monotone"
                                        dataKey="predictedPrice"
                                        stroke="#ca8a04"
                                        strokeWidth={3}
                                        strokeDasharray="6 6"
                                        dot={false}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="deals-card">
                        <div className="chart-title">История торгов</div>

                        <table>
                            <thead>
                            <tr>
                                <th>Дата</th>
                                <th>Средняя цена</th>
                                <th>Минимум</th>
                                <th>Максимум</th>
                                <th>Кол-во сделок</th>
                            </tr>
                            </thead>

                            <tbody>
                            {aggregatedHistory.map((item) => (
                                <tr key={item.date}>
                                    <td>{new Date(item.date).toLocaleDateString("ru-RU")}</td>
                                    <td>{formatMoney(item.avgPrice)}</td>
                                    <td>{formatMoney(item.minPrice)}</td>
                                    <td>{formatMoney(item.maxPrice)}</td>
                                    <td>{item.transactionsCount}</td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </div>
    );
}
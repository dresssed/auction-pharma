import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

import { createBid, getMyBids, cancelBid } from "../api/bidsApi";
import type { Bid } from "../api/bidsApi";
import { getProducts } from "../api/productsApi";
import { getMyMatches } from "../api/matchesApi";
import type { Match } from "../api/matchesApi";
import { createRating } from "../api/ratingsApi";
import { PriceForecastPage } from "../components/PriceForecastPage";

import "../styles/BuyerDashboard.css";

type Product = {
    id: number;
    name_ru: string;
    name_eng: string;
    inn_name: string;
    cas_number: string;
    unit: string;
};

type ActiveTab = "create" | "my" | "deals" | "forecast";

type StatusTab = "active" | "partially_filled" | "expired" | "cancelled";

function translateBidStatus(status: string) {
    const statuses: Record<string, string> = {
        active: "Активная",
        expired: "Истекшая",
        cancelled: "Отменённая",
        partially_filled: "Частично исполненная",
    };

    return statuses[status] || status;
}

export default function BuyerDashboard() {
    const navigate = useNavigate();

    const [activeTab, setActiveTab] = useState<ActiveTab>("create");
    const [statusTab, setStatusTab] = useState<StatusTab>("active");

    const [products, setProducts] = useState<Product[]>([]);
    const [myBids, setMyBids] = useState<Bid[]>([]);
    const [matches, setMatches] = useState<Match[]>([]);

    const [search, setSearch] = useState("");
    const [ratingMatch, setRatingMatch] = useState<Match | null>(null);
    const [stars, setStars] = useState(5);

    const [form, setForm] = useState({
        product_id: "",
        quantity: "",
        price_per_unit: "",
    });

    const [errors, setErrors] = useState({
        product_id: "",
        quantity: "",
        price_per_unit: "",
    });

    useEffect(() => {
        getProducts().then(setProducts);
    }, []);

    useEffect(() => {
        if (activeTab === "my") {
            getMyBids().then(setMyBids);
        }

        if (activeTab === "deals") {
            getMyMatches().then(setMatches);
        }
    }, [activeTab]);

    const filteredProducts = products.filter((p) =>
        `${p.name_ru} ${p.name_eng} ${p.inn_name} ${p.cas_number}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const selectedProduct = products.find(
        (p) => p.id === Number(form.product_id)
    );

    const visibleBids = myBids.filter((bid) => bid.status === statusTab);

    const total =
        Number(form.quantity) > 0 && Number(form.price_per_unit) > 0
            ? Number(form.quantity) * Number(form.price_per_unit)
            : 0;

    const handleChange = (
        e: ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ): void => {
        setForm({
            ...form,
            [e.target.name]: e.target.value,
        });
    };

    const validateBidForm = () => {
        const newErrors = {
            product_id: "",
            quantity: "",
            price_per_unit: "",
        };

        if (!form.product_id) {
            newErrors.product_id = "Выберите товар";
        }

        if (!form.quantity) {
            newErrors.quantity = "Введите количество";
        } else if (Number(form.quantity) <= 0) {
            newErrors.quantity = "Количество должно быть больше 0";
        }

        if (!form.price_per_unit) {
            newErrors.price_per_unit = "Введите цену";
        } else if (Number(form.price_per_unit) <= 0) {
            newErrors.price_per_unit = "Цена должна быть больше 0";
        }

        setErrors(newErrors);

        return (
            !newErrors.product_id &&
            !newErrors.quantity &&
            !newErrors.price_per_unit
        );
    };

    const handleCreateBuyBid = async () => {
        if (!validateBidForm()) return;

        try {
            await createBid({
                product_id: Number(form.product_id),
                quantity: Number(form.quantity),
                price_per_unit: Number(form.price_per_unit),
                bid_type: "buy",
            });

            alert("Заявка на покупку создана");

            setForm({
                product_id: "",
                quantity: "",
                price_per_unit: "",
            });

            const updatedBids = await getMyBids();
            setMyBids(updatedBids);
        } catch (e: unknown) {
            if (axios.isAxiosError(e)) {
                alert(e.response?.data?.detail || "Ошибка создания заявки");
            } else {
                alert("Ошибка создания заявки");
            }
        }
    };

    const handleCancelBid = async (id: number) => {
        await cancelBid(id);
        const data = await getMyBids();
        setMyBids(data);
    };

    const isRatingAvailable = (matchedAt: string) => {
        const matchedDate = new Date(matchedAt);
        const deadline = new Date(matchedDate);
        deadline.setDate(deadline.getDate() + 7);

        return new Date() <= deadline;
    };

    return (
        <div className="buyer-page">
            <header className="buyer-header">
                <h1>Личный кабинет покупателя</h1>
                <p>
                    {activeTab === "create" && "Создание заявок"}
                    {activeTab === "my" && "Мои заявки"}
                    {activeTab === "deals" && "Сделки"}
                    {activeTab === "forecast" && "Прогнозирование цен"}
                </p>
            </header>

            <main className="buyer-shell">
                <div className={`buyer-tabs ${activeTab}`}>
                    <div className={`buyer-slider ${activeTab}`} />

                    <button onClick={() => setActiveTab("create")}>Создать</button>

                    <button onClick={() => setActiveTab("my")}>Мои заявки</button>

                    <button onClick={() => setActiveTab("deals")}>Сделки</button>

                    <button onClick={() => setActiveTab("forecast")}>Прогноз цен</button>
                </div>

                {activeTab === "forecast" && <PriceForecastPage />}

                {activeTab !== "forecast" && (
                    <section className={activeTab === "deals" ? "" : "buyer-card"}>
                        {activeTab === "create" && (
                            <>
                                <div className="buyer-card-header">
                                    <h2>Новая заявка</h2>
                                    <p>Выберите товар и заполните параметры</p>
                                </div>

                                <div className="buyer-form">
                                    <input
                                        className="buyer-input"
                                        placeholder="Поиск"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                    />

                                    <div className="form-group">
                                        <select
                                            className={`buyer-input ${
                                                errors.product_id ? "input-error" : ""
                                            }`}
                                            name="product_id"
                                            value={form.product_id}
                                            onChange={handleChange}
                                        >
                                            <option value="">Выберите товар</option>

                                            {filteredProducts.map((p) => (
                                                <option key={p.id} value={p.id}>
                                                    {p.name_ru} ({p.unit})
                                                </option>
                                            ))}
                                        </select>

                                        {errors.product_id && (
                                            <span className="field-error">{errors.product_id}</span>
                                        )}
                                    </div>

                                    <div className="buyer-row">
                                        <div className="form-group">
                                            <div className="input-with-unit">
                                                <input
                                                    className={`buyer-input ${
                                                        errors.quantity ? "input-error" : ""
                                                    }`}
                                                    name="quantity"
                                                    placeholder="Количество"
                                                    value={form.quantity}
                                                    onChange={handleChange}
                                                />

                                                <span>{selectedProduct?.unit || "ед."}</span>
                                            </div>

                                            {errors.quantity && (
                                                <span className="field-error">{errors.quantity}</span>
                                            )}
                                        </div>

                                        <div className="form-group">
                                            <div className="input-with-unit">
                                                <input
                                                    className={`buyer-input ${
                                                        errors.price_per_unit ? "input-error" : ""
                                                    }`}
                                                    name="price_per_unit"
                                                    placeholder="Цена"
                                                    value={form.price_per_unit}
                                                    onChange={handleChange}
                                                />

                                                <span>за 1 {selectedProduct?.unit || "ед."}</span>
                                            </div>

                                            {errors.price_per_unit && (
                                                <span className="field-error">
                          {errors.price_per_unit}
                        </span>
                                            )}
                                        </div>
                                    </div>

                                    {total > 0 && (
                                        <div className="buyer-total">
                                            Итого: <strong>{total.toLocaleString()} ₽</strong>
                                        </div>
                                    )}

                                    <button
                                        className="buyer-create-btn"
                                        onClick={handleCreateBuyBid}
                                    >
                                        Создать заявку
                                    </button>
                                </div>
                            </>
                        )}

                        {activeTab === "my" && (
                            <>
                                <h2>Мои заявки</h2>

                                <div className={`bid-status-tabs ${statusTab}`}>
                                    <div className={`bid-status-slider ${statusTab}`} />

                                    <button onClick={() => setStatusTab("active")}>
                                        Активные
                                    </button>

                                    <button onClick={() => setStatusTab("partially_filled")}>
                                        Частично
                                    </button>

                                    <button onClick={() => setStatusTab("expired")}>
                                        Истекшие
                                    </button>

                                    <button onClick={() => setStatusTab("cancelled")}>
                                        Отмененные
                                    </button>
                                </div>

                                {visibleBids.length === 0 ? (
                                    <p className="empty-text">Нет заявок в выбранном статусе</p>
                                ) : (
                                    visibleBids.map((bid) => {
                                        const quantity = Number(bid.quantity);
                                        const remaining = Number(bid.remaining_quantity);
                                        const filled = quantity - remaining;

                                        const progress =
                                            quantity > 0 ? Math.round((filled / quantity) * 100) : 0;

                                        return (
                                            <div className="bid-card" key={bid.id}>
                                                <h3>Заявка №{bid.id}</h3>

                                                <p>
                                                    <b>Товар:</b>{" "}
                                                    {bid.product_name ?? `ID ${bid.product_id}`}
                                                </p>

                                                <p>
                                                    <b>Цена:</b> {bid.price_per_unit}
                                                </p>

                                                <div className="bid-quantity-box">
                                                    <p>
                                                        <b>Исходный объём:</b> {bid.quantity}
                                                    </p>

                                                    <p>
                                                        <b>Исполнено:</b> {filled.toFixed(3)}
                                                    </p>

                                                    <p>
                                                        <b>Остаток:</b> {remaining.toFixed(3)}
                                                    </p>
                                                </div>

                                                <div className="progress-bar">
                                                    <div style={{ width: `${progress}%` }} />
                                                </div>

                                                <p className="progress-text">Исполнено {progress}%</p>

                                                <p>
                                                    <b>Срок действия:</b>{" "}
                                                    {bid.expiration_date
                                                        ? new Date(bid.expiration_date).toLocaleDateString(
                                                            "ru-RU"
                                                        )
                                                        : "30 дней"}
                                                </p>

                                                <p>
                                                    <b>Статус:</b> {translateBidStatus(bid.status)}
                                                </p>

                                                {statusTab === "active" && (
                                                    <button
                                                        className="bid-cancel-btn"
                                                        onClick={() => handleCancelBid(bid.id)}
                                                    >
                                                        Отменить
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    })
                                )}
                            </>
                        )}

                        {activeTab === "deals" && (
                            <div className="deals-layout">
                                <div className="buyer-card deals-panel">
                                    <h2>Сделки</h2>

                                    <div className="deals-list">
                                        {matches
                                            .filter((match) => match.status !== "completed")
                                            .map((match) => (
                                                <div key={match.id} className="deal-card">
                                                    <div className="deal-card-top">
                                                        <h3>Сделка №{match.id}</h3>

                                                        <span>
                              {match.status === "pending" && "В процессе"}
                                                            {match.status === "completed" && "Завершена"}
                                                            {match.status === "cancelled" && "Отменена"}
                                                            {match.status === "rated" && "Оценена"}
                            </span>
                                                    </div>

                                                    <p>
                                                        <b>Товар:</b>{" "}
                                                        {match.product_name ?? `ID ${match.product_id}`}
                                                    </p>



                                                    <div className="deal-summary">
                                                        <p>
                                                            <b>Количество сделки:</b> {match.quantity}
                                                        </p>
                                                        <p>
                                                            <b>Цена за единицу:</b> {match.price}
                                                        </p>
                                                        <p>
                                                            <b>Итоговая сумма:</b> {match.total_amount}
                                                        </p>
                                                    </div>

                                                    <div className="deal-remains">
                                                        <p>
                                                            <b>Остаток заявки покупателя:</b>{" "}
                                                            {match.buy_remaining_quantity ?? "0"}
                                                        </p>
                                                        <p>
                                                            <b>Остаток заявки поставщика:</b>{" "}
                                                            {match.sell_remaining_quantity ?? "0"}
                                                        </p>
                                                    </div>

                                                    <div className="deal-card-footer">
                                                        {match.status === "pending" && (
                                                            <button
                                                                className="pay-button"
                                                                onClick={() => navigate(`/payment/${match.id}`)}
                                                            >
                                                                Перейти к оплате
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                    </div>
                                </div>

                                <div className="buyer-card deals-panel">
                                    <h2>Ожидают оценки</h2>

                                    <div className="deals-list">
                                        {matches.filter((match) => match.status === "completed")
                                            .length === 0 ? (
                                            <p>Нет сделок для оценки</p>
                                        ) : (
                                            matches
                                                .filter(
                                                    (match) =>
                                                        match.status === "completed" &&
                                                        isRatingAvailable(match.matched_at)
                                                )
                                                .map((match) => (
                                                    <div key={match.id} className="deal-card">
                                                        <h3>Сделка №{match.id}</h3>

                                                        <p>
                                                            Товар: {match.product_name ?? match.product_id}
                                                        </p>
                                                        <p>Количество: {match.quantity}</p>
                                                        <p>Цена за единицу: {match.price}</p>

                                                        <button
                                                            className="rate-button"
                                                            onClick={() => setRatingMatch(match)}
                                                        >
                                                            Оценить поставщика
                                                        </button>
                                                    </div>
                                                ))
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </section>
                )}

                {ratingMatch && (
                    <div className="modal-overlay">
                        <div className="modal">
                            <h2>Оценка поставщика</h2>

                            <div className="stars">
                                {[1, 2, 3, 4, 5].map((s) => (
                                    <span
                                        key={s}
                                        className={s <= stars ? "star active" : "star"}
                                        onClick={() => setStars(s)}
                                    >
                    ★
                  </span>
                                ))}
                            </div>

                            <div className="modal-actions">
                                <button
                                    className="submit"
                                    onClick={async () => {
                                        try {
                                            await createRating(ratingMatch.id, stars);

                                            alert("Спасибо за оценку!");
                                            setRatingMatch(null);

                                            setMatches((prev) =>
                                                prev.map((m) =>
                                                    m.id === ratingMatch.id
                                                        ? { ...m, status: "rated" }
                                                        : m
                                                )
                                            );
                                        } catch (e) {
                                            console.error(e);
                                            alert("Ошибка при отправке оценки");
                                        }
                                    }}
                                >
                                    Отправить
                                </button>

                                <button onClick={() => setRatingMatch(null)}>Отмена</button>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
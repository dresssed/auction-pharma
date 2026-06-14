import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import axios from "axios";

import { createBid, getMyBids, cancelBid } from "../api/bidsApi";
import type { Bid } from "../api/bidsApi";
import { getProducts } from "../api/productsApi";
import { getMe } from "../api/usersApi";
import type { Match } from "../api/matchesApi";
import { getMyMatches } from "../api/matchesApi";
import { getUserRating } from "../api/ratingsApi";
import { PriceForecastPage } from "../components/PriceForecastPage";

import "../styles/SupplierDashboard.css";

type Product = {
    id: number;
    name_ru: string;
    name_eng: string;
    inn_name: string;
    cas_number: string;
    unit: string;
};

type CurrentUser = {
    id: number;
    email: string;
    role: "admin" | "buyer" | "supplier";
    is_verified: boolean;
    is_rejected: boolean;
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

export default function SupplierDashboard() {
    const [activeTab, setActiveTab] = useState<ActiveTab>("create");
    const [statusTab, setStatusTab] = useState<StatusTab>("active");
    const [dealTab, setDealTab] = useState<"pending" | "completed">("pending");

    const [user, setUser] = useState<CurrentUser | null>(null);
    const [products, setProducts] = useState<Product[]>([]);
    const [myBids, setMyBids] = useState<Bid[]>([]);
    const [matches, setMatches] = useState<Match[]>([]);
    const [search, setSearch] = useState("");
    const [rating, setRating] = useState<number | null>(null);

    const [form, setForm] = useState({
        product_id: "",
        quantity: "",
        price_per_unit: "",
        required_quality_standard: "",
        required_storage_conditions: "",
    });

    const [errors, setErrors] = useState({
        product_id: "",
        quantity: "",
        price_per_unit: "",
    });

    useEffect(() => {
        getMe().then(setUser);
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

    useEffect(() => {
        if (!user) return;

        getUserRating(user.id)
            .then((data) => setRating(data.rating))
            .catch(console.error);
    }, [user]);

    const isApproved = user?.is_verified ?? false;
    const isRejected = user?.is_rejected ?? false;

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

    const validateForm = () => {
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

    const handleCancelBid = async (id: number) => {
        await cancelBid(id);
        const data = await getMyBids();
        setMyBids(data);
    };

    const handleCreateSellBid = async () => {
        if (!validateForm()) return;

        try {
            await createBid({
                product_id: Number(form.product_id),
                quantity: Number(form.quantity),
                price_per_unit: Number(form.price_per_unit),
                bid_type: "sell",
                required_quality_standard: form.required_quality_standard || null,
                required_storage_conditions: form.required_storage_conditions || null,
            });

            alert("Заявка на продажу создана");

            setForm({
                product_id: "",
                quantity: "",
                price_per_unit: "",
                required_quality_standard: "",
                required_storage_conditions: "",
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

    const normalizeStars = (value: number | string | null | undefined) => {
        const ratingValue = Number(value ?? 0);

        if (Number.isNaN(ratingValue) || ratingValue <= 0) {
            return 0;
        }

        return Math.min(5, Math.max(0, ratingValue));
    };

    const renderStars = (ratingValue: number | string | null | undefined) => {
        const stars = Math.round(normalizeStars(ratingValue));

        return "★".repeat(stars) + "☆".repeat(5 - stars);
    };

    const activeDeals = matches.filter((match) => match.status === "pending");

    const completedDeals = matches.filter(
        (match) => match.status === "completed" || match.status === "rated"
    );

    const visibleDeals = dealTab === "pending" ? activeDeals : completedDeals;

    return (
        <div className="supplier-page">
            <header className="supplier-header">
                <h1>Личный кабинет поставщика</h1>

                <div className="supplier-rating">
                    <div className="supplier-stars">{renderStars(rating)}</div>

                    <div className="supplier-rating-value">
                        {normalizeStars(rating).toFixed(1)}
                    </div>
                </div>

                <p>
                    {activeTab === "create" && "Создание заявок на продажу"}
                    {activeTab === "my" && "Мои заявки"}
                    {activeTab === "deals" && "Мои сделки"}
                    {activeTab === "forecast" && "Прогнозирование цен"}
                </p>

                <div className={`supplier-tabs ${activeTab}`}>
                    <div className={`supplier-slider ${activeTab}`} />

                    <button onClick={() => setActiveTab("create")}>
                        Создать заявку
                    </button>

                    <button onClick={() => setActiveTab("my")}>Мои заявки</button>

                    <button onClick={() => setActiveTab("deals")}>Мои сделки</button>

                    <button onClick={() => setActiveTab("forecast")}>Прогноз цен</button>
                </div>
            </header>

            <main className="supplier-content">
                {isRejected ? (
                    <div className="supplier-blocked-card rejected">
                        <span className="supplier-badge">REJECTED</span>
                        <h2>Доступ отклонён</h2>
                        <p>
                            Администратор отказал в подтверждении аккаунта поставщика.
                            Проверьте корректность документов и обратитесь к администратору.
                        </p>
                    </div>
                ) : !isApproved ? (
                    <div className="supplier-blocked-card">
                        <span className="supplier-badge">PENDING</span>
                        <h2>Аккаунт ожидает подтверждения</h2>
                        <p>
                            Администратор ещё не одобрил ваш аккаунт поставщика. После
                            подтверждения вы сможете создавать заявки.
                        </p>
                    </div>
                ) : (
                    <>
                        {activeTab === "forecast" && <PriceForecastPage />}

                        {activeTab !== "forecast" && (
                            <section className="supplier-card">
                                {activeTab === "create" && (
                                    <>
                                        <div className="supplier-card-header">
                                            <span className="supplier-badge">SELL BID</span>
                                            <h2>Новая заявка</h2>
                                            <p>Выберите товар, укажите количество и цену за единицу.</p>
                                        </div>

                                        <div className="supplier-form">
                                            <input
                                                className="supplier-input"
                                                placeholder="Поиск товара"
                                                value={search}
                                                onChange={(e) => setSearch(e.target.value)}
                                            />

                                            <div className="form-group">
                                                <select
                                                    className={`supplier-input ${
                                                        errors.product_id ? "input-error" : ""
                                                    }`}
                                                    name="product_id"
                                                    value={form.product_id}
                                                    onChange={handleChange}
                                                >
                                                    <option value="">Выберите товар</option>

                                                    {filteredProducts.map((p) => (
                                                        <option key={p.id} value={p.id}>
                                                            {p.name_ru} / {p.name_eng} — {p.cas_number} (
                                                            {p.unit})
                                                        </option>
                                                    ))}
                                                </select>

                                                {errors.product_id && (
                                                    <span className="field-error">
                            {errors.product_id}
                          </span>
                                                )}
                                            </div>

                                            <div className="supplier-row">
                                                <div className="form-group">
                                                    <div className="input-with-unit">
                                                        <input
                                                            className={`supplier-input ${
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
                                                        <span className="field-error">
                              {errors.quantity}
                            </span>
                                                    )}
                                                </div>

                                                <div className="form-group">
                                                    <div className="input-with-unit">
                                                        <input
                                                            className={`supplier-input ${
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

                                            <input
                                                className="supplier-input"
                                                name="required_quality_standard"
                                                placeholder="Требования к качеству, необязательно"
                                                value={form.required_quality_standard}
                                                onChange={handleChange}
                                            />

                                            <input
                                                className="supplier-input"
                                                name="required_storage_conditions"
                                                placeholder="Условия хранения, необязательно"
                                                value={form.required_storage_conditions}
                                                onChange={handleChange}
                                            />

                                            {total > 0 && (
                                                <div className="supplier-total">
                                                    Итого: <strong>{total.toLocaleString()} ₽</strong>
                                                </div>
                                            )}

                                            <button
                                                className="supplier-create-btn"
                                                onClick={handleCreateSellBid}
                                            >
                                                Создать заявку
                                            </button>
                                        </div>
                                    </>
                                )}

                                {activeTab === "my" && (
                                    <>
                                        <div className="supplier-card-header">
                                            <span className="supplier-badge">MY BIDS</span>
                                            <h2>Мои заявки</h2>
                                            <p>Выберите статус, чтобы посмотреть нужные заявки.</p>
                                        </div>

                                        <div className={`supplier-status-tabs ${statusTab}`}>
                                            <div className={`supplier-status-slider ${statusTab}`} />

                                            <button onClick={() => setStatusTab("active")}>
                                                Активные
                                            </button>

                                            <button
                                                onClick={() => setStatusTab("partially_filled")}
                                            >
                                                Частично
                                            </button>

                                            <button onClick={() => setStatusTab("expired")}>
                                                Истекшие
                                            </button>

                                            <button onClick={() => setStatusTab("cancelled")}>
                                                Отменённые
                                            </button>
                                        </div>

                                        {myBids.length === 0 ? (
                                            <p className="supplier-empty">У вас пока нет заявок</p>
                                        ) : visibleBids.length === 0 ? (
                                            <p className="supplier-empty">
                                                Нет заявок в выбранном статусе
                                            </p>
                                        ) : (
                                            <div className="supplier-bids-list">
                                                {visibleBids.map((bid: Bid) => {
                                                    const quantity = Number(bid.quantity);
                                                    const remaining = Number(bid.remaining_quantity);
                                                    const filled = quantity - remaining;

                                                    const progress =
                                                        quantity > 0
                                                            ? Math.round((filled / quantity) * 100)
                                                            : 0;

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

                                                            <p className="progress-text">
                                                                Исполнено {progress}%
                                                            </p>

                                                            <p>
                                                                <b>Срок действия:</b>{" "}
                                                                {bid.expiration_date
                                                                    ? new Date(
                                                                        bid.expiration_date
                                                                    ).toLocaleDateString("ru-RU")
                                                                    : "30 дней"}
                                                            </p>

                                                            <p>
                                                                <b>Статус:</b>{" "}
                                                                {translateBidStatus(bid.status)}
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
                                                })}
                                            </div>
                                        )}
                                    </>
                                )}

                                {activeTab === "deals" && (
                                    <>
                                        <div className="supplier-card-header">
                                            <span className="supplier-badge">DEALS</span>
                                            <h2>Мои сделки</h2>
                                            <p>Список сделок по вашим заявкам.</p>
                                        </div>

                                        {matches.length === 0 ? (
                                            <p className="supplier-empty">У вас пока нет сделок</p>
                                        ) : (
                                            <>
                                                <div className={`deal-tabs ${dealTab}`}>
                                                    <div className={`deal-tabs-slider ${dealTab}`} />

                                                    <button onClick={() => setDealTab("pending")}>
                                                        В процессе
                                                    </button>

                                                    <button onClick={() => setDealTab("completed")}>
                                                        Завершенные
                                                    </button>
                                                </div>

                                                <div className="supplier-deals-list">
                                                    {visibleDeals.length === 0 ? (
                                                        <p className="supplier-empty">
                                                            {dealTab === "pending"
                                                                ? "Нет сделок в процессе"
                                                                : "Нет завершенных сделок"}
                                                        </p>
                                                    ) : (
                                                        visibleDeals.map((match) => (
                                                            <div key={match.id} className="deal-card">
                                                                <div className="deal-card-top">
                                                                    <h3>Сделка №{match.id}</h3>
                                                                    <span>
                                    {match.status === "pending" &&
                                        "В процессе"}
                                                                        {match.status === "completed" &&
                                                                            "Завершена"}
                                                                        {match.status === "rated" && "Оценена"}
                                                                        {match.status === "cancelled" &&
                                                                            "Отменена"}
                                  </span>
                                                                </div>

                                                                <p>
                                                                    <b>Товар:</b>{" "}
                                                                    {match.product_name ??
                                                                        `ID ${match.product_id}`}
                                                                </p>



                                                                <div className="deal-summary">
                                                                    <p>
                                                                        <b>Количество сделки:</b> {match.quantity}
                                                                    </p>
                                                                    <p>
                                                                        <b>Цена за единицу:</b> {match.price}
                                                                    </p>
                                                                    <p>
                                                                        <b>Итоговая сумма:</b>{" "}
                                                                        {match.total_amount}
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
                                                            </div>
                                                        ))
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </>
                                )}
                            </section>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}
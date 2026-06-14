import { useEffect, useState } from "react";
import { getPendingSuppliers, approveSupplier, rejectSupplier } from "../api/adminApi";
import { createProduct, getProducts } from "../api/productsApi";
import "../styles/AdminDashboard.css";
import {api} from "../api/client.ts";
import axios from "axios";

type Supplier = {
    id: number;
    email: string;
    full_name: string;
    company_name: string;
    inn: string;
    license_number?: string | null;
    license_expiration_date?: string | null;
    gmp_certified: boolean;

};

type Product = {
    id: number;
    cas_number: string;
    inn_name: string;
    name_ru: string;
    name_eng: string;
    unit: string;
};

export default function AdminDashboard() {
    const [activeTab, setActiveTab] = useState<"suppliers" | "products">("suppliers");
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [productSearch, setProductSearch] = useState("");

    const [productForm, setProductForm] = useState({
        cas_number: "",
        inn_name: "",
        name_ru: "",
        name_eng: "",
        unit: "",
        quality_parameters: "",
        storage_requirements: "",
        pharmacopoeia: "",
    });

    const loadSuppliers = async () => {
        const data = await getPendingSuppliers();
        setSuppliers(data);
    };

    const loadProducts = async () => {
        const data = await getProducts();
        setProducts(data);
    };

    useEffect(() => {
        const loadData = async () => {
            const [suppliersData, productsData] = await Promise.all([
                getPendingSuppliers(),
                getProducts(),
            ]);

            setSuppliers(suppliersData);
            setProducts(productsData);
        };

        loadData();
    }, []);

    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

    const filteredProducts = products
        .filter((p) =>
            `${p.name_ru} ${p.name_eng} ${p.inn_name} ${p.cas_number}`
                .toLowerCase()
                .includes(productSearch.toLowerCase())
        )
        .sort((a, b) => {
            const nameA = a.name_ru || a.name_eng;
            const nameB = b.name_ru || b.name_eng;

            const result = nameA.localeCompare(nameB, "ru", {
                sensitivity: "base",
            });

            return sortOrder === "asc" ? result : -result;
        });

    const handleApprove = async (id: number) => {
        await approveSupplier(id);
        await loadSuppliers();
    };

    const handleReject = async (id: number) => {
        await rejectSupplier(id);
        await loadSuppliers();
    };

    const handleProductChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setProductForm({
            ...productForm,
            [e.target.name]: e.target.value,
        });
    };

    const handleCreateProduct = async () => {
        await createProduct(productForm);
        await loadProducts();
        alert("Товар добавлен");

        setProductForm({
            cas_number: "",
            inn_name: "",
            name_ru: "",
            name_eng: "",
            unit: "",
            quality_parameters: "",
            storage_requirements: "",
            pharmacopoeia: "",
        });
    };

    const handleDeleteProduct = async (id: number) => {
        const confirmed = window.confirm(
            "Удалить товар?"
        );

        if (!confirmed) return;

        try {
            await api.delete(`/products/${id}`);

            setProducts((prev) =>
                prev.filter((product) => product.id !== id)
            );
        } catch (error) {
            console.error(error);

            if (axios.isAxiosError(error)) {
                alert(
                    error.response?.data?.detail ||
                    "Ошибка при удалении товара"
                );
            } else {
                alert("Неизвестная ошибка");
            }
        }
    };

    return (
        <div className="admin-page">
            <header className="admin-header">
                <h1>Панель администратора</h1>
                <p>Управление поставщиками и справочником товаров</p>

                <div className={`admin-tabs ${activeTab}`}>
                    <div className={`admin-slider ${activeTab}`}></div>

                    <button onClick={() => setActiveTab("suppliers")}>
                        Заявки поставщиков
                    </button>

                    <button onClick={() => setActiveTab("products")}>
                        Товары
                    </button>
                </div>
            </header>

            <main className="admin-content">
                {activeTab === "suppliers" && (
                    <section className="admin-card">
                        <div className="admin-card-header">
                            <span className="admin-badge">SUPPLIERS</span>
                            <h2>Ожидают одобрения</h2>
                            <p>Заявки поставщиков на подтверждение доступа.</p>
                        </div>

                        {suppliers.length === 0 ? (
                            <p className="admin-empty">Нет заявок</p>
                        ) : (
                            <div className="supplier-list">
                                {suppliers.map((s) => (
                                    <div key={s.id} className="supplier-card">
                                        <div>
                                            <h3>{s.company_name}</h3>
                                            <p><b>Email:</b> {s.email}</p>
                                            <p><b>ФИО:</b> {s.full_name}</p>
                                            <p><b>ИНН:</b> {s.inn}</p>
                                            <p><b>Лицензия:</b> {s.license_number || "—"}</p>
                                            <p><b>GMP:</b> {s.gmp_certified ? "Да" : "Нет"}</p>
                                            <p>
                                                <b>Срок лицензии:</b>{" "}
                                                {s.license_expiration_date
                                                    ? new Date(s.license_expiration_date).toLocaleDateString("ru-RU")
                                                    : "—"}
                                            </p>
                                        </div>

                                        <div className="supplier-actions">
                                            <button
                                                className="admin-approve-btn"
                                                onClick={() => handleApprove(s.id)}
                                            >
                                                Одобрить
                                            </button>

                                            <button
                                                className="admin-reject-btn"
                                                onClick={() => handleReject(s.id)}
                                            >
                                                Отказать
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                )}

                {activeTab === "products" && (
                    <div className="admin-products-grid">
                        <section className="admin-card">
                            <div className="admin-card-header">
                                <span className="admin-badge">PRODUCT</span>
                                <h2>Добавить товар</h2>
                                <p>Создание нового товара в каталоге фармацевтического сырья.</p>
                            </div>

                            <div className="product-form">
                                <div className="admin-row">
                                    <input name="cas_number" placeholder="CAS номер" value={productForm.cas_number} onChange={handleProductChange} />
                                    <input name="inn_name" placeholder="МНН" value={productForm.inn_name} onChange={handleProductChange} />
                                </div>

                                <div className="admin-row">
                                    <input name="name_ru" placeholder="Название RU" value={productForm.name_ru} onChange={handleProductChange} />
                                    <input name="name_eng" placeholder="Название EN" value={productForm.name_eng} onChange={handleProductChange} />
                                </div>

                                <input name="unit" placeholder="Единица измерения" value={productForm.unit} onChange={handleProductChange} />
                                <input name="quality_parameters" placeholder="Параметры качества" value={productForm.quality_parameters} onChange={handleProductChange} />
                                <input name="storage_requirements" placeholder="Условия хранения" value={productForm.storage_requirements} onChange={handleProductChange} />
                                <input name="pharmacopoeia" placeholder="Фармакопея" value={productForm.pharmacopoeia} onChange={handleProductChange} />

                                <button className="admin-create-btn" onClick={handleCreateProduct}>
                                    Добавить товар
                                </button>
                            </div>
                        </section>

                        <section className="admin-card">
                            <div className="admin-card-header">
                                <span className="admin-badge">CATALOG</span>
                                <h2>Список товаров</h2>
                                <p>Поиск по названию, МНН или CAS номеру.</p>
                            </div>

                            <div className="admin-products-top">
                                <input
                                    className="admin-search"
                                    placeholder="Поиск товара"
                                    value={productSearch}
                                    onChange={(e) => setProductSearch(e.target.value)}
                                />

                                <div className="admin-sort">
                                    <button
                                        className={sortOrder === "asc" ? "active" : ""}
                                        onClick={() => setSortOrder("asc")}
                                    >
                                        А–Я
                                    </button>

                                    <button
                                        className={sortOrder === "desc" ? "active" : ""}
                                        onClick={() => setSortOrder("desc")}
                                    >
                                        Я–А
                                    </button>
                                </div>
                            </div>

                            <div className="products-list">
                                {filteredProducts.length === 0 ? (
                                    <p className="admin-empty">Товары не найдены</p>
                                ) : (
                                    filteredProducts.map((p) => (
                                        <div className="product-card" key={p.id}>
                                            <div className="admin-product-top">
                                                <div>
                                                    <h3>{p.name_ru}</h3>
                                                    <p>{p.name_eng}</p>

                                                    <div className="product-meta">
                                                        <span>CAS: {p.cas_number}</span>
                                                        <span>МНН: {p.inn_name}</span>
                                                        <span>Ед.: {p.unit}</span>
                                                    </div>
                                                </div>

                                                <button
                                                    className="delete-product-btn"
                                                    onClick={() => handleDeleteProduct(p.id)}
                                                >
                                                    Удалить
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </section>
                    </div>
                )}
            </main>
        </div>
    );
}
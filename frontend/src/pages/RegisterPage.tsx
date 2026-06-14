import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import "../styles/RegisterPage.css";
import axios from "axios";
import "../styles/AuthLayout.css";

export default function RegisterPage() {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        email: "",
        password: "",
        role: "buyer",
        full_name: "",
        company_name: "",
        inn: "",
        phone: "",
        gmp_certified: false,
        license_number: "",
        license_expiration_date: "",
    });
    const [errors, setErrors] = useState<Record<string, string>>({});

    const validateRegister = () => {
        const newErrors: Record<string, string> = {};

        if (!form.email.trim()) {
            newErrors.email = "Введите email";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
            newErrors.email = "Некорректный email";
        }

        if (!form.password) {
            newErrors.password = "Введите пароль";
        } else if (form.password.length < 6) {
            newErrors.password = "Пароль должен быть не короче 6 символов";
        }

        if (!form.full_name.trim()) {
            newErrors.full_name = "Введите ФИО";
        }

        if (!form.company_name.trim()) {
            newErrors.company_name = "Введите название компании";
        }

        if (!form.inn.trim()) {
            newErrors.inn = "Введите ИНН";
        } else if (!/^\d{10}$|^\d{12}$/.test(form.inn)) {
            newErrors.inn = "ИНН должен содержать 10 или 12 цифр";
        }

        if (form.phone && !/^\+?\d{10,15}$/.test(form.phone.replace(/\s/g, ""))) {
            newErrors.phone = "Некорректный номер телефона";
        }

        if (form.role === "supplier") {
            if (!form.license_number.trim()) {
                newErrors.license_number = "Введите номер лицензии";
            }

            if (!form.license_expiration_date) {
                newErrors.license_expiration_date = "Укажите срок действия лицензии";
            }
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleRegister = async () => {
        if (!validateRegister()) return;
        try {
            const payload = {
                ...form,
                license_expiration_date: form.license_expiration_date
                    ? `${form.license_expiration_date}T00:00:00Z`
                    : null,
            };

            await api.post("/users/register", payload);

            alert("Регистрация успешна");
            navigate("/login");
        } catch (e: unknown) {
            if (axios.isAxiosError(e)) {
                alert(e.response?.data?.detail || "Ошибка регистрации");
            } else {
                alert("Ошибка регистрации");
            }
        }
    };

    return (
        <div className="register-page">
            <div className="register-bg-glow"></div>

            <section className="register-card">
                <div className="register-header">
                    <span className="register-badge">ACCOUNT</span>
                    <h1>Регистрация</h1>
                    <p>Создайте аккаунт для работы с заявками и сделками.</p>
                </div>

                <form
                    className="register-form"
                    onSubmit={(e) => {
                        e.preventDefault();
                        handleRegister();
                    }}
                >
                    <div className="register-role-switch">
                        <button
                            className={form.role === "buyer" ? "active" : ""}
                            onClick={() =>
                                setForm((prev) => ({ ...prev, role: "buyer" }))
                            }
                            type="button"
                        >
                            Покупатель
                        </button>

                        <button
                            className={form.role === "supplier" ? "active" : ""}
                            onClick={() =>
                                setForm((prev) => ({ ...prev, role: "supplier" }))
                            }
                            type="button"
                        >
                            Поставщик
                        </button>
                    </div>

                    <input
                        name="email"
                        placeholder="Email"
                        value={form.email}
                        onChange={handleChange}
                    />
                    {errors.email && <span className="field-error">{errors.email}</span>}

                    <input
                        name="password"
                        type="password"
                        placeholder="Пароль"
                        value={form.password}
                        onChange={handleChange}
                    />
                    {errors.password && <span className="field-error">{errors.password}</span>}

                    <input
                        name="full_name"
                        placeholder="ФИО"
                        value={form.full_name}
                        onChange={handleChange}
                    />
                    {errors.full_name && <span className="field-error">{errors.full_name}</span>}

                    <input
                        name="company_name"
                        placeholder="Компания"
                        value={form.company_name}
                        onChange={handleChange}
                    />
                    {errors.company_name && <span className="field-error">{errors.company_name}</span>}

                    <div className="register-row">
                        <input
                            name="inn"
                            placeholder="ИНН"
                            value={form.inn}
                            onChange={handleChange}
                        />
                        {errors.inn && <span className="field-error">{errors.inn}</span>}

                        <input
                            name="phone"
                            placeholder="Телефон"
                            value={form.phone}
                            onChange={handleChange}
                        />
                        {errors.phone && <span className="field-error">{errors.phone}</span>}
                    </div>

                    {form.role === "supplier" && (
                        <div className="supplier-fields">
                            <input
                                name="license_number"
                                placeholder="Номер лицензии"
                                value={form.license_number}
                                onChange={handleChange}
                            />
                            {errors.license_number && <span className="field-error">{errors.license_number}</span>}

                            <input
                                name="license_expiration_date"
                                type="date"
                                value={form.license_expiration_date}
                                onChange={handleChange}
                            />
                            {errors.license_expiration_date && (
                                <span className="field-error">{errors.license_expiration_date}</span>
                            )}

                            <label className="register-checkbox">
                                <input
                                    type="checkbox"
                                    checked={form.gmp_certified}
                                    onChange={(e) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            gmp_certified: e.target.checked,
                                        }))
                                    }
                                />
                                <span>GMP сертифицирован</span>
                            </label>
                        </div>
                    )}

                    <button type="submit" className="register-submit">
                        Зарегистрироваться
                    </button>

                    <button
                        className="register-login"
                        onClick={() => navigate("/login")}
                        type="button"
                    >
                        Уже есть аккаунт
                    </button>
                </form>
            </section>
        </div>
    );
}
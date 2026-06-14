import { useState } from "react";
import { login } from "../api/authApi";
import { saveToken } from "../utils/auth";
import { useNavigate } from "react-router-dom";
import { getMe } from "../api/usersApi.ts";
// import "../styles/LoginPage.css";
import "../styles/AuthLayout.css";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const navigate = useNavigate();
    const [errors, setErrors] = useState({
        email: "",
        password: "",
    });

    const validateLogin = () => {
        const newErrors = {
            email: "",
            password: "",
        };

        if (!email.trim()) {
            newErrors.email = "Введите email";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            newErrors.email = "Некорректный email";
        }

        if (!password) {
            newErrors.password = "Введите пароль";
        } else if (password.length < 6) {
            newErrors.password = "Пароль должен быть не короче 6 символов";
        }

        setErrors(newErrors);

        return !newErrors.email && !newErrors.password;
    };

    const handleLogin = async () => {
        if (!validateLogin()) return;
        try {
            const data = await login(email, password);

            saveToken(data.access_token);

            const user = await getMe();

            if (user.role === "admin") {
                navigate("/admin");
            } else if (user.role === "supplier") {
                navigate("/supplier");
            } else if (user.role === "buyer") {
                navigate("/buyer");
            }
        } catch {
            alert("Ошибка логина");
        }
    };



    return (
        <div className="auth-page">
            <div className="auth-left">
                <div className="auth-card">
                    <span className="auth-badge">ACCOUNT</span>
                    <h2>Вход</h2>
                    <p>Войдите в систему для работы с заявками и сделками.</p>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleLogin();
                        }}
                    >
                        <input
                            className="auth-input"
                            placeholder="Email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                        {errors.email && <span className="field-error">{errors.email}</span>}

                        <input
                            className="auth-input"
                            type="password"
                            placeholder="Пароль"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                        {errors.password && <span className="field-error">{errors.password}</span>}

                        <button type="submit" className="auth-btn">
                            Войти
                        </button>
                    </form>

                    <p
                        className="auth-link"
                        onClick={() => navigate("/register")}
                    >
                        Нет аккаунта? Зарегистрироваться
                    </p>
                </div>
            </div>

            <div className="auth-right">
                <div className="auth-info">
                    <h1>Pharma Marketplace</h1>
                    <p>
                        Платформа для торговли фармацевтическим сырьём между
                        поставщиками и покупателями.
                    </p>

                    <ul>
                        <li>Прозрачные сделки</li>
                        <li>Быстрое сопоставление заявок</li>
                        <li>Управление торгами</li>
                    </ul>
                </div>
            </div>
        </div>
    );
}
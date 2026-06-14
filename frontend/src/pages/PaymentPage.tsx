import { useNavigate, useParams } from "react-router-dom";
import { payMatch } from "../api/matchesApi";
import "../styles/PaymentPage.css";

export default function PaymentPage() {
    const { matchId } = useParams();
    const navigate = useNavigate();

    const handlePay = async () => {
        if (!matchId) return;

        await payMatch(Number(matchId));

        alert("Оплата успешно подтверждена");
        navigate("/buyer");
    };

    return (
        <div className="payment-page">
            <div className="payment-card">
                <div className="payment-badge">DEMO PAYMENT</div>

                <h1>Оплата сделки №{matchId}</h1>

                <p className="payment-text">
                    Это демонстрационная страница оплаты. В прототипе платёж считается
                    успешным после нажатия кнопки.
                </p>

                <div className="payment-info">
                    <div>
                        <span>Способ оплаты</span>
                        <b>Банковская карта</b>
                    </div>

                    <div>
                        <span>Статус</span>
                        <b>Ожидает оплаты</b>
                    </div>
                </div>

                <button className="confirm-pay-button" onClick={handlePay}>
                    Оплатить
                </button>

                <button className="back-button" onClick={() => navigate(-1)}>
                    Назад
                </button>
            </div>
        </div>
    );
}
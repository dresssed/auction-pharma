import {BrowserRouter, Routes, Route, Navigate} from "react-router-dom";
import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import BuyerDashboard from "../pages/BuyerDashboard";
import SupplierDashboard from "../pages/SupplierDashboard";
import AdminDashboard from "../pages/AdminDashboard";
import ProtectedRoute from "./ProtectedRoute";
// import RoleProtectedRoute from "./RoleProtectedRoute";
import PaymentPage from "../pages/PaymentPage.tsx";

export default function AppRouter() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Navigate to="/login" replace />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route
                    path="/buyer"
                    element={
                        <ProtectedRoute>
                            <BuyerDashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/supplier"
                    element={
                        <ProtectedRoute>
                            <SupplierDashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/admin"
                    element={
                        <ProtectedRoute>
                            <AdminDashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/payment/:matchId"
                    element={
                        <ProtectedRoute>
                            <PaymentPage />
                        </ProtectedRoute>
                    }
                />
            </Routes>
        </BrowserRouter>
    );
}
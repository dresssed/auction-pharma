import { Navigate } from "react-router-dom";
import { getToken } from "../utils/auth";
import type { ReactNode } from "react";

type Props = {
    children: ReactNode;
};

export default function ProtectedRoute({ children }: Props) {
    const token = getToken();

    if (!token) {
        return <Navigate to="/login" />;
    }

    return children;
}

import { Navigate } from "react-router-dom";
import { getUserRole } from "../utils/auth";
import type { ReactNode } from "react";

type Props = {
    children: ReactNode;
    role: string;
};

export default function RoleProtectedRoute({ children, role }: Props) {
    const userRole = getUserRole();

    if (!userRole) {
        return <Navigate to="/login" />;
    }

    if (userRole !== role) {
        return <Navigate to="/login" />;
    }

    return children;
}
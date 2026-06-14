import { api } from "./client";

export const login = async (email: string, password: string) => {
    const formData = new URLSearchParams();

    formData.append("username", email); // ВАЖНО
    formData.append("password", password);

    const response = await api.post("/users/login", formData, {
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
        },
    });

    return response.data;
};
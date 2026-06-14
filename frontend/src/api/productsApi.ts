import { api } from "./client";

export const getProducts = async () => {
    const res = await api.get("/products");
    return res.data;
};

export const createProduct = async (data: {
    cas_number: string;
    inn_name: string;
    name_ru: string;
    name_eng: string;
    unit: string;
    quality_parameters?: string;
    storage_requirements?: string;
    pharmacopoeia?: string;
}) => {
    const res = await api.post("/products", data);
    return res.data;
};
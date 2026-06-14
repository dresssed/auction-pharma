import { api } from "./client";


export const getPendingSuppliers = async () => {
    const res = await api.get("/users/suppliers/pending");
    return res.data;
};

export const approveSupplier = async (supplierId: number) => {
    const res = await api.patch(`/users/suppliers/${supplierId}/approve`);
    return res.data;
};

export const rejectSupplier = async (supplierId: number) => {
    const response = await api.patch(`/users/suppliers/${supplierId}/reject`);
    return response.data;
};
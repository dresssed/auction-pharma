import { api } from "./client";
export type BidStatus = "active" | "expired" | "cancelled" | "partially_filled | filled";

export type Bid = {
    id: number;
    product_id: number;
    quantity: number;
    product_name?: string | null;
    price_per_unit: number;
    bid_type: "buy" | "sell";
    status: BidStatus;
    created_at?: string;
    remaining_quantity: string;
    expiration_date?: string | null;
};

export type CreateBidDto = {
    product_id: number;
    quantity: number;
    price_per_unit: number;
    bid_type: "buy" | "sell";

    required_quality_standard?: string | null;
    required_storage_conditions?: string | null;
};

export const createBid = async (data: CreateBidDto) => {
    const res = await api.post("/bids", data);
    return res.data;
};

export const getMyBids = async (): Promise<Bid[]> => {
    const response = await api.get("/bids/my");
    return response.data;
};

export const cancelBid = async (bidId: number): Promise<Bid> => {
    const response = await api.patch(`/bids/${bidId}/cancel`);
    return response.data;
};


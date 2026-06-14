import { api } from "./client";

export type MatchStatus = "pending" | "completed" | "cancelled" | "rated";

export interface MatchUserInfo {
    id: number;
    email: string;
    company_name?: string | null;
    phone?: string | null;
}

export interface Match {
    id: number;
    buy_bid_id: number;
    sell_bid_id: number;
    product_id: number;
    product_name?: string | null;

    price: string;
    quantity: string;
    total_amount: string;
    spread?: string | null;

    status: MatchStatus;
    matched_at: string;

    buy_remaining_quantity?: string | null;
    sell_remaining_quantity?: string | null;

    buyer: MatchUserInfo;
    supplier: MatchUserInfo;
}

export const getMatches = async (): Promise<Match[]> => {
    const response = await api.get("/matches");
    return response.data;
};

export const getMyMatches = async (): Promise<Match[]> => {
    const response = await api.get<Match[]>("/matches/my");
    return response.data;
};

export const payMatch = async (matchId: number): Promise<Match> => {
    const response = await api.post<Match>(`/matches/${matchId}/pay`);
    return response.data;
};


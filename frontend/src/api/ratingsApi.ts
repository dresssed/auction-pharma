import {api} from "./client.ts";

export const getUserRating = async (userId: number) => {
    const response = await api.get(`/ratings/users/${userId}/rating`);
    return response.data;
};

export const createRating = async (
    matchId: number,
    stars: number
) => {
    return api.post("/ratings/", {
        match_id: matchId,
        stars,
    });
};

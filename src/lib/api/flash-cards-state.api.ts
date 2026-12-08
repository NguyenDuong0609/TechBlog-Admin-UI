import http, { ApiResponse } from "./http";

export type FlashCardStateName = "draft" | "in_review" | "approved_one" | "approved_two" | "published";

export interface FlashCardStateItem {
    id: string;
    title: string;
    question: string;
    answer: string;
    state: FlashCardStateName;
    createdAt: string;
    updatedAt: string;
    createdBy?: {
        id: string;
        username?: string;
        first_name?: string;
        last_name?: string;
        email?: string;
    };
}

export interface FlashCardTransition {
    id: string;
    fromState: FlashCardStateName;
    toState: FlashCardStateName;
    comment?: string | null;
    transitionedAt: string;
    transitionedBy?: {
        username?: string;
        first_name?: string;
        last_name?: string;
    };
}

export const flashCardsStateApi = {
    getAll: async (limit = 50, offset = 0): Promise<ApiResponse<{
        items: FlashCardStateItem[];
        total: number;
        limit: number;
        offset: number;
    }>> => http.get("/flash-cards-state", { params: { limit, offset } }),
    create: async (data: { title: string; question: string; answer: string }): Promise<ApiResponse<FlashCardStateItem>> =>
        http.post("/flash-cards-state", data),
    update: async (id: string, data: { title?: string; question?: string; answer?: string }): Promise<ApiResponse<FlashCardStateItem>> =>
        http.patch(`/flash-cards-state/${id}`, data),
    submit: async (id: string, comment?: string): Promise<ApiResponse<FlashCardStateItem>> =>
        http.post(`/flash-cards-state/${id}/submit`, { comment }),
    getAllowedTransitions: async (id: string): Promise<ApiResponse<FlashCardStateName[]>> =>
        http.get(`/flash-cards-state/${id}/allowed-transitions`),
    getTransitionHistory: async (id: string): Promise<ApiResponse<FlashCardTransition[]>> =>
        http.get(`/flash-cards-state/${id}/transitions`),
    approve: async (id: string, comment?: string) =>
        http.post<ApiResponse<FlashCardStateItem>>(`/flash-cards-state/${id}/approve`, { comment }),
    reject: async (id: string, comment: string) =>
        http.post<ApiResponse<FlashCardStateItem>>(`/flash-cards-state/${id}/reject`, { comment }),
    publish: async (id: string, comment?: string) =>
        http.post<ApiResponse<FlashCardStateItem>>(`/flash-cards-state/${id}/publish`, { comment }),
};

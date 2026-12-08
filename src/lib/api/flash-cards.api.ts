import http, { ApiResponse } from "./http";

export interface FlashCardItem {
    id: string;
    vocabulary: string;
    definition: string;
    meaning: string;
    pronunciation?: string | null;
    examples?: string[];
    image?: string | null;
    is_memorized?: boolean;
    created_at?: string;
}

export const flashCardsApi = {
    getAll: async (): Promise<ApiResponse<FlashCardItem[] | { items: FlashCardItem[] }>> =>
        http.get("/flash-cards"),

    getById: async (id: string): Promise<ApiResponse<FlashCardItem>> =>
        http.get(`/flash-cards/${id}`),

    create: async (formData: FormData): Promise<ApiResponse<FlashCardItem>> =>
        http.post("/flash-cards", formData),

    update: async (id: string, data: Partial<Omit<FlashCardItem, "id">>): Promise<ApiResponse<FlashCardItem>> =>
        http.patch(`/flash-cards/${id}`, data),

    delete: async (id: string): Promise<ApiResponse<void>> =>
        http.delete(`/flash-cards/${id}`),
};


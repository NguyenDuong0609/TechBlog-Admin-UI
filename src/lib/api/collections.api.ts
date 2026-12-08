import http, { ApiResponse } from "./http";

export type CollectionLevel = "EASY" | "MEDIUM" | "HARD" | "CHAOS";

export interface CollectionItem {
    id: string;
    name: string;
    description?: string | null;
    level: CollectionLevel;
    is_public: boolean;
    image?: string | null;
    created_at?: string;
}

export const collectionsApi = {
    getAll: async (params?: {
        offset?: number;
        limit?: number;
        level?: CollectionLevel[];
    }): Promise<ApiResponse<{ items: CollectionItem[]; count?: number; total?: number }>> =>
        http.get("/collections", { params: { offset: 0, limit: 20, ...params } }),

    getById: async (id: string): Promise<ApiResponse<CollectionItem>> =>
        http.get(`/collections/${id}`),

    create: async (formData: FormData): Promise<ApiResponse<CollectionItem>> =>
        http.post("/collections", formData),

    update: async (
        id: string,
        data: Partial<Pick<CollectionItem, "name" | "description" | "level" | "is_public">>,
    ): Promise<ApiResponse<CollectionItem>> => http.patch(`/collections/${id}`, data),

    delete: async (id: string): Promise<ApiResponse<void>> =>
        http.delete(`/collections/${id}`),
};


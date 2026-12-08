import http, { ApiResponse } from "@/lib/api/http";
import type { Category, FindAllResponse } from "@/types/api";

export interface CreateCategoryPayload {
    name: string;
    slug?: string;
    description?: string;
    color?: string;
    icon?: string;
}

export type UpdateCategoryPayload = Partial<CreateCategoryPayload>;

export const categoriesApi = {
    getAll: async (offset = 0, limit = 100): Promise<ApiResponse<FindAllResponse<Category>>> => {
        return http.get("/categories", { params: { offset, limit } });
    },

    getById: async (id: string): Promise<ApiResponse<Category>> => {
        return http.get(`/categories/${id}`);
    },

    create: async (data: CreateCategoryPayload): Promise<ApiResponse<Category>> => {
        return http.post("/admin/categories", data);
    },

    update: async (id: string, data: UpdateCategoryPayload): Promise<ApiResponse<Category>> => {
        return http.patch(`/admin/categories/${id}`, data);
    },

    delete: async (id: string): Promise<ApiResponse<void>> => {
        return http.delete(`/admin/categories/${id}`);
    },
};

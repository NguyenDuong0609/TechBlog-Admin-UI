import http, { ApiResponse } from "./http";
import type { FindAllResponse, Tag } from "@/types/api";

export interface CreateTagPayload {
    name: string;
    slug?: string;
}

export type UpdateTagPayload = Partial<CreateTagPayload>;

export const tagsApi = {
    getAll: async (offset = 0, limit = 100): Promise<ApiResponse<FindAllResponse<Tag>>> => {
        return http.get("/tags", { params: { offset, limit } });
    },

    getPopular: async (limit = 10): Promise<ApiResponse<Tag[]>> => {
        return http.get("/tags/popular", { params: { limit } });
    },

    getById: async (id: string): Promise<ApiResponse<Tag>> => {
        return http.get(`/tags/${id}`);
    },

    create: async (data: CreateTagPayload): Promise<ApiResponse<Tag>> => {
        return http.post("/tags", data);
    },

    update: async (id: string, data: UpdateTagPayload): Promise<ApiResponse<Tag>> => {
        return http.patch(`/admin/tags/${id}`, data);
    },

    delete: async (id: string): Promise<ApiResponse<void>> => {
        return http.delete(`/admin/tags/${id}`);
    },
};

import http, { ApiResponse } from "./http";
import type { Series } from "@/types/api";

export interface SeriesListResponse {
    items: Series[];
    total: number;
}

export interface CreateSeriesPayload {
    title: string;
    slug?: string;
    description?: string;
    coverImage?: string;
}

export const seriesApi = {
    getAll: async (offset = 0, limit = 50): Promise<ApiResponse<SeriesListResponse>> => {
        return http.get("/series", { params: { offset, limit } });
    },

    getBySlug: async (slug: string): Promise<ApiResponse<Series>> => {
        return http.get(`/series/${slug}`);
    },

    create: async (data: CreateSeriesPayload): Promise<ApiResponse<Series>> => {
        return http.post("/series", data);
    },

    update: async (id: string, data: Partial<CreateSeriesPayload>): Promise<ApiResponse<Series>> => {
        return http.patch(`/series/${id}`, data);
    },

    delete: async (id: string): Promise<ApiResponse<void>> => {
        return http.delete(`/series/${id}`);
    },

    addPost: async (seriesId: string, postId: string, order?: number): Promise<ApiResponse<unknown>> => {
        return http.post(`/series/${seriesId}/posts`, { postId, order });
    },
};


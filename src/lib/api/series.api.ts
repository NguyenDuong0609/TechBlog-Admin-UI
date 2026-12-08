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

    getMy: async (): Promise<ApiResponse<Series[] | SeriesListResponse>> => {
        return http.get("/series/my");
    },

    getBySlug: async (slug: string): Promise<ApiResponse<Series>> => {
        return http.get(`/series/${slug}`);
    },

    getPostProgress: async (slug: string, postSlug: string): Promise<ApiResponse<unknown>> => {
        return http.get(`/series/${slug}/posts/${postSlug}`);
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

    removePost: async (seriesId: string, postId: string): Promise<ApiResponse<void>> => {
        return http.delete(`/series/${seriesId}/posts/${postId}`);
    },

    reorderPosts: async (seriesId: string, orderedPostIds: string[]): Promise<ApiResponse<void>> => {
        return http.patch(`/series/${seriesId}/posts/reorder`, { orderedPostIds });
    },
};


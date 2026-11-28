import http, { ApiResponse } from "./http";
import type { FindAllResponse, Post, PostLevel, PostStatus } from "@/types/api";

export interface QueryPostsParams {
    status?: PostStatus;
    categoryId?: string;
    tag?: string;
    level?: PostLevel;
    authorId?: string;
    search?: string;
    sort?: "newest" | "oldest" | "popular" | "trending";
    offset?: number;
    limit?: number;
}

export interface CreatePostPayload {
    title: string;
    slug?: string;
    content: Record<string, unknown> | string;
    excerpt?: string;
    coverImage?: string;
    categoryId?: string;
    tagIds?: string[];
    tagNames?: string[];
    level?: PostLevel;
    metaTitle?: string;
    metaDescription?: string;
}

export type UpdatePostPayload = Partial<CreatePostPayload>;

export const postsApi = {
    getAllAdmin: async (params?: QueryPostsParams): Promise<ApiResponse<FindAllResponse<Post>>> => {
        return http.get("/posts/admin", { params: { limit: 100, offset: 0, ...params } });
    },

    getMyPosts: async (params?: QueryPostsParams): Promise<ApiResponse<FindAllResponse<Post>>> => {
        return http.get("/posts/my", { params: { limit: 100, offset: 0, ...params } });
    },

    getPublic: async (params?: QueryPostsParams): Promise<ApiResponse<FindAllResponse<Post>>> => {
        return http.get("/posts", { params: { limit: 100, offset: 0, ...params } });
    },

    getById: async (id: string): Promise<ApiResponse<Post>> => {
        return http.get(`/posts/${id}`);
    },

    getMyPostById: async (id: string): Promise<ApiResponse<Post>> => {
        return http.get(`/posts/my/${id}`);
    },

    create: async (data: CreatePostPayload): Promise<ApiResponse<Post>> => {
        return http.post("/posts", data);
    },

    update: async (id: string, data: UpdatePostPayload): Promise<ApiResponse<Post>> => {
        return http.patch(`/posts/${id}`, data);
    },

    delete: async (id: string): Promise<ApiResponse<void>> => {
        return http.delete(`/posts/${id}`);
    },

    restore: async (id: string): Promise<ApiResponse<Post>> => {
        return http.post(`/posts/${id}/restore`);
    },

    submit: async (id: string): Promise<ApiResponse<Post>> => {
        return http.post(`/posts/${id}/submit`);
    },

    publish: async (id: string): Promise<ApiResponse<Post>> => {
        return http.post(`/posts/${id}/publish`);
    },

    archive: async (id: string): Promise<ApiResponse<Post>> => {
        return http.post(`/posts/${id}/archive`);
    },

    approve: async (id: string): Promise<ApiResponse<Post>> => {
        return http.post(`/posts/${id}/approve`);
    },

    reject: async (id: string, reason: string): Promise<ApiResponse<Post>> => {
        return http.post(`/posts/${id}/reject`, { reason });
    },
};

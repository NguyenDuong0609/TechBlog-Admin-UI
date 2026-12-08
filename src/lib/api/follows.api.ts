import http, { ApiResponse } from "./http";
import type { Category, User } from "@/types/api";

export const followsApi = {
    followUser: async (userId: string): Promise<ApiResponse<{ success: boolean; message?: string }>> =>
        http.post(`/users/${userId}/follow`),

    unfollowUser: async (userId: string): Promise<ApiResponse<{ success: boolean; message?: string }>> =>
        http.delete(`/users/${userId}/follow`),

    isFollowingUser: async (userId: string): Promise<ApiResponse<{ isFollowing: boolean }>> =>
        http.get(`/users/${userId}/is-following`),

    getUserFollowers: async (
        userId: string,
        offset = 0,
        limit = 20,
    ): Promise<ApiResponse<User[] | { items: User[]; total?: number }>> =>
        http.get(`/users/${userId}/followers`, { params: { offset, limit } }),

    getMyFollowing: async (
        offset = 0,
        limit = 20,
    ): Promise<ApiResponse<User[] | { items: User[]; total?: number }>> =>
        http.get("/users/me/following", { params: { offset, limit } }),

    followCategory: async (categoryId: string): Promise<ApiResponse<{ success: boolean }>> =>
        http.post(`/categories/${categoryId}/follow`),

    unfollowCategory: async (categoryId: string): Promise<ApiResponse<{ success: boolean }>> =>
        http.delete(`/categories/${categoryId}/follow`),

    isFollowingCategory: async (categoryId: string): Promise<ApiResponse<{ isFollowing: boolean }>> =>
        http.get(`/categories/${categoryId}/is-following`),

    getMyFollowedCategories: async (): Promise<ApiResponse<Category[] | { items: Category[] }>> =>
        http.get("/users/me/followed-categories"),

    getAuthorProfile: async (identifier: string): Promise<ApiResponse<User & { posts?: unknown[] }>> =>
        http.get(`/authors/${encodeURIComponent(identifier)}`),
};


import http, { ApiResponse } from "./http";
import type { DashboardStats, Post } from "@/types/api";

export const dashboardApi = {
    getStats: async (): Promise<ApiResponse<DashboardStats>> => {
        return http.get("/dashboard/stats");
    },

    getTopPosts: async (limit = 5): Promise<ApiResponse<Post[]>> => {
        return http.get("/dashboard/top-posts", { params: { limit } });
    },

    getHealth: async (): Promise<ApiResponse<{ status: string }>> => {
        return http.get("/health");
    },
};


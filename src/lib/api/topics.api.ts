import http, { ApiResponse } from "./http";
import type { FindAllResponse } from "@/types/api";

export interface Topic {
    id: string;
    name: string;
    description?: string | null;
    created_at?: string;
    updated_at?: string;
}

export interface TopicPayload {
    name: string;
    description?: string;
}

export const topicsApi = {
    getAll: async (): Promise<ApiResponse<FindAllResponse<Topic>>> => http.get("/topics"),
    create: async (data: TopicPayload): Promise<ApiResponse<Topic>> => http.post("/admin/topics", data),
    update: async (id: string, data: Partial<TopicPayload>): Promise<ApiResponse<Topic>> =>
        http.patch(`/admin/topics/${id}`, data),
    delete: async (id: string): Promise<ApiResponse<void>> => http.delete(`/admin/topics/${id}`),
};

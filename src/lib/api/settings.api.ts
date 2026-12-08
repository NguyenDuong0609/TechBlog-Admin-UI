import http, { ApiResponse } from "./http";
import type { SettingItem } from "@/types/api";

export const settingsApi = {
    getAll: async (): Promise<ApiResponse<SettingItem[]>> => {
        return http.get("/settings");
    },

    getByKey: async (key: string): Promise<ApiResponse<SettingItem>> => {
        return http.get(`/settings/${encodeURIComponent(key)}`);
    },

    upsert: async (
        key: string,
        data: { value: unknown; description?: string; isPublic?: boolean }
    ): Promise<ApiResponse<SettingItem>> => {
        return http.put(`/admin/settings/${encodeURIComponent(key)}`, data);
    },
};


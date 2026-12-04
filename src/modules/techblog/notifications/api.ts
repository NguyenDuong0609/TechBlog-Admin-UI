import http, { ApiResponse } from "@/lib/api/http";
import type { FindAllResponse, NotificationItem } from "@/types/api";

export const notificationsApi = {
    list: async (params?: {
        isRead?: boolean;
        offset?: number;
        limit?: number;
    }): Promise<ApiResponse<FindAllResponse<NotificationItem>>> => {
        return http.get("/notifications", { params: { limit: 20, offset: 0, ...params } });
    },

    getUnreadCount: async (): Promise<ApiResponse<{ unreadCount: number }>> => {
        return http.get("/notifications/unread-count");
    },

    markAsRead: async (id: string): Promise<ApiResponse<{ success: boolean }>> => {
        return http.patch(`/notifications/${id}/read`);
    },

    markAllAsRead: async (): Promise<ApiResponse<{ success: boolean }>> => {
        return http.patch("/notifications/read-all");
    },

    remove: async (id: string): Promise<ApiResponse<{ success: boolean }>> => {
        return http.delete(`/notifications/${id}`);
    },
};


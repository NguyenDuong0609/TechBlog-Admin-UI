import http, { ApiResponse } from "./http";

export interface CheckinStatus {
    checkedInToday?: boolean;
    hasCheckedInToday?: boolean;
    lastCheckinDate?: string | null;
    streak?: number;
}

export interface CheckinStats {
    totalCheckins?: number;
    currentStreak?: number;
    longestStreak?: number;
    [key: string]: unknown;
}

export interface CheckinRecord {
    id: string;
    checkinDate?: string;
    created_at?: string;
    streak?: number;
}

export const checkinApi = {
    perform: async (): Promise<ApiResponse<CheckinRecord>> =>
        http.post("/checkin"),

    getStatus: async (): Promise<ApiResponse<CheckinStatus>> =>
        http.get("/checkin/status"),

    getStats: async (): Promise<ApiResponse<CheckinStats>> =>
        http.get("/checkin/stats"),

    getHistory: async (limit = 30, offset = 0): Promise<ApiResponse<CheckinRecord[] | { items: CheckinRecord[]; total?: number }>> =>
        http.get("/checkin/history", { params: { limit, offset } }),
};


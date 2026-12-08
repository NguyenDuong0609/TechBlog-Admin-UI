import http, { ApiResponse } from "./http";

export type QueueName = "email-queue" | "image-queue" | "notification-queue";

export interface QueueStatus {
    name?: string;
    waiting?: number;
    active?: number;
    completed?: number;
    failed?: number;
    delayed?: number;
    paused?: number;
    [key: string]: unknown;
}

export interface HealthReport {
    status?: string;
    info?: Record<string, unknown>;
    error?: Record<string, unknown>;
    details?: Record<string, unknown>;
    [key: string]: unknown;
}

export const queuesApi = {
    getQueueStatus: async (name: QueueName): Promise<ApiResponse<QueueStatus>> =>
        http.get(`/admin/queues/${name}/status`),

    getJobStatus: async (name: QueueName, jobId: string): Promise<ApiResponse<Record<string, unknown>>> =>
        http.get(`/admin/queues/${name}/jobs/${encodeURIComponent(jobId)}`),

    getHealth: async (): Promise<ApiResponse<HealthReport>> =>
        http.get("/health"),

    getReady: async (): Promise<ApiResponse<HealthReport>> =>
        http.get("/health/ready"),

    getLive: async (): Promise<ApiResponse<HealthReport>> =>
        http.get("/health/live"),
};


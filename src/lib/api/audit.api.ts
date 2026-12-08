import http, { ApiResponse } from "./http";

export interface AuditEventRecord {
    id: string;
    event_type: "security" | "business";
    action: string;
    actor_user_id?: string | null;
    subject_user_id?: string | null;
    resource_type?: string | null;
    resource_id?: string | null;
    metadata?: Record<string, string | number | boolean | null>;
    created_at: string;
}

export interface AuditFilters {
    eventType?: "security" | "business";
    action?: string;
    userId?: string;
    resourceType?: string;
    resourceId?: string;
    limit?: number;
    offset?: number;
}

export const auditApi = {
    getEvents: async (params: AuditFilters = {}): Promise<ApiResponse<{
        items: AuditEventRecord[];
        total: number;
        limit: number;
        offset: number;
    }>> =>
        http.get("/admin/audit/events", { params: { limit: 50, offset: 0, ...params } }),

    getByUser: async (userId: string, limit = 50, offset = 0): Promise<ApiResponse<{
        items: AuditEventRecord[];
        total: number;
        limit: number;
        offset: number;
    }>> =>
        http.get("/admin/audit/user", { params: { userId, limit, offset } }),

    getByResource: async (resource: string, resourceId: string, limit = 50, offset = 0): Promise<ApiResponse<{
        items: AuditEventRecord[];
        total: number;
        limit: number;
        offset: number;
    }>> =>
        http.get("/admin/audit/resource", { params: { resource, resourceId, limit, offset } }),
};

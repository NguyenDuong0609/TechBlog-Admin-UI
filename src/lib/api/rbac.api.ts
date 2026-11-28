import http, { ApiResponse } from "./http";
import type { AuditEvent, FindAllResponse, PermissionItem, UserRole } from "@/types/api";

export const rbacApi = {
    getRoles: async (): Promise<ApiResponse<FindAllResponse<UserRole> | UserRole[]>> => {
        return http.get("/user-roles");
    },

    createRole: async (data: { name: string; description?: string }): Promise<ApiResponse<UserRole>> => {
        return http.post("/user-roles", data);
    },

    updateRole: async (id: string, data: { name?: string; description?: string }): Promise<ApiResponse<UserRole>> => {
        return http.patch(`/user-roles/${id}`, data);
    },

    deleteRole: async (id: string): Promise<ApiResponse<void>> => {
        return http.delete(`/user-roles/${id}`);
    },

    getPermissions: async (): Promise<ApiResponse<PermissionItem[]>> => {
        return http.get("/permissions");
    },

    getRolePermissions: async (): Promise<ApiResponse<UserRole[]>> => {
        return http.get("/permissions/roles");
    },

    replaceRolePermissions: async (roleId: string, codes: string[]): Promise<ApiResponse<UserRole>> => {
        return http.put(`/permissions/roles/${roleId}`, { codes });
    },

    getAuditEvents: async (params?: {
        eventType?: "security" | "business";
        action?: string;
        userId?: string;
        resourceType?: string;
        limit?: number;
        offset?: number;
    }): Promise<ApiResponse<AuditEvent[] | FindAllResponse<AuditEvent>>> => {
        return http.get("/audit/events", { params: { limit: 50, offset: 0, ...params } });
    },
};


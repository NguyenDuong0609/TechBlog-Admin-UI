import http, { ApiResponse } from "./http";
import type { AuditEvent, FindAllResponse, PermissionItem, UserRole } from "@/types/api";

export const rbacApi = {
    getRoles: async (): Promise<ApiResponse<FindAllResponse<UserRole> | UserRole[]>> => {
        return http.get("/admin/user-roles");
    },

    createRole: async (data: { name: string; description?: string }): Promise<ApiResponse<UserRole>> => {
        return http.post("/admin/user-roles", data);
    },

    updateRole: async (id: string, data: { name?: string; description?: string }): Promise<ApiResponse<UserRole>> => {
        return http.patch(`/admin/user-roles/${id}`, data);
    },

    deleteRole: async (id: string): Promise<ApiResponse<void>> => {
        return http.delete(`/admin/user-roles/${id}`);
    },

    getPermissions: async (): Promise<ApiResponse<PermissionItem[]>> => {
        return http.get("/admin/permissions");
    },

    getRolePermissions: async (): Promise<ApiResponse<UserRole[]>> => {
        return http.get("/admin/permissions/roles");
    },

    replaceRolePermissions: async (roleId: string, codes: string[]): Promise<ApiResponse<UserRole>> => {
        return http.put(`/admin/permissions/roles/${roleId}`, { codes });
    },

    getAuditEvents: async (params?: {
        eventType?: "security" | "business";
        action?: string;
        userId?: string;
        resourceType?: string;
        limit?: number;
        offset?: number;
    }): Promise<ApiResponse<AuditEvent[] | FindAllResponse<AuditEvent>>> => {
        return http.get("/admin/audit/events", { params: { limit: 50, offset: 0, ...params } });
    },
};


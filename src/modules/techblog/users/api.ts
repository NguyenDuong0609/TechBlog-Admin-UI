import http, { ApiResponse } from "@/lib/api/http";
import type { FindAllResponse, User, UserRoleName } from "@/types/api";

export interface QueryUsersParams {
    page?: number;
    offset?: number;
    limit?: number;
    role?: UserRoleName;
    isActive?: boolean;
    search?: string;
}

export interface CreateUserPayload {
    first_name: string;
    last_name: string;
    email: string;
    username: string;
    password: string;
    phone_number?: string;
}

export interface UpdateUserPayload {
    first_name?: string;
    last_name?: string;
    phone_number?: string;
    bio?: string;
    avatar?: string;
    website?: string;
    socialLinks?: Record<string, string>;
}

export const usersApi = {
    getAll: async (params?: QueryUsersParams): Promise<ApiResponse<FindAllResponse<User>>> => {
        return http.get("/admin/users", { params: { limit: 100, offset: 0, ...params } });
    },

    getMe: async (): Promise<ApiResponse<User>> => {
        return http.get("/users/me");
    },

    updateMe: async (data: UpdateUserPayload): Promise<ApiResponse<User>> => {
        return http.patch("/users/me", data);
    },

    getById: async (id: string): Promise<ApiResponse<User>> => {
        return http.get(`/users/${id}`);
    },

    create: async (data: CreateUserPayload): Promise<ApiResponse<User>> => {
        return http.post("/admin/users", data);
    },

    update: async (id: string, data: UpdateUserPayload): Promise<ApiResponse<User>> => {
        return http.patch(`/users/${id}`, data);
    },

    updateRole: async (id: string, role: UserRoleName): Promise<ApiResponse<User>> => {
        return http.patch(`/admin/users/${id}/role`, { role });
    },

    updateStatus: async (id: string, isActive: boolean): Promise<ApiResponse<User>> => {
        return http.patch(`/admin/users/${id}/status`, { isActive });
    },

    delete: async (id: string): Promise<ApiResponse<void>> => {
        return http.delete(`/admin/users/${id}`);
    },

    uploadStudentCards: async (formData: FormData): Promise<ApiResponse<unknown>> => {
        return http.post("/admin/users/student-cards", formData);
    },
};

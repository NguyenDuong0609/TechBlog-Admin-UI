import http, { ApiResponse } from "./http";
import type { ProjectId } from "@/modules/project-modules";
import type { User } from "@/types/api";

export interface AuthResult {
    ok?: boolean;
    requiresTwoFactor?: boolean;
    challengeToken?: string;
}

export interface SignInPayload {
    projectId: ProjectId;
    email: string;
    password: string;
    twoFactorCode?: string;
}

export interface SignUpPayload {
    projectId: ProjectId;
    first_name: string;
    last_name: string;
    email: string;
    password: string;
    username?: string;
}

export const authApi = {
    signIn: async (payload: SignInPayload): Promise<ApiResponse<AuthResult>> => {
        return http.post("/auth/login", payload);
    },

    signUp: async (payload: SignUpPayload): Promise<ApiResponse<AuthResult>> => {
        return http.post("/auth/sign-up", payload);
    },

    getMe: async (): Promise<ApiResponse<User>> => {
        return http.get("/auth/me");
    },

    logout: async (): Promise<ApiResponse<{ message: string }>> => {
        return http.post("/auth/logout");
    },

    requestPasswordReset: async (
        projectId: ProjectId,
        email: string,
    ): Promise<ApiResponse<{ message: string }>> => {
        return http.post("/auth/password-reset", { projectId, action: "request", email });
    },

    confirmPasswordReset: async (
        projectId: ProjectId,
        token: string,
        password: string,
    ): Promise<ApiResponse<{ message: string }>> => {
        return http.post("/auth/password-reset", {
            projectId,
            action: "confirm",
            token,
            password,
        });
    },

    setupTwoFactor: async (password: string): Promise<ApiResponse<{ secret: string; otpauthUrl?: string; qrCodeDataUrl?: string }>> => {
        return http.post("/proxy/auth/2fa/setup", { password });
    },

    enableTwoFactor: async (code: string): Promise<ApiResponse<{ enabled: boolean }>> => {
        return http.post("/proxy/auth/2fa/enable", { code });
    },

    disableTwoFactor: async (password: string, code: string): Promise<ApiResponse<{ enabled: boolean }>> => {
        return http.post("/proxy/auth/2fa/disable", { password, code });
    },

    requestEmailVerification: async (): Promise<ApiResponse<{ message?: string }>> => {
        return http.post("/proxy/auth/email-verification/request");
    },

    confirmEmailVerification: async (token: string): Promise<ApiResponse<{ message?: string }>> => {
        return http.post("/proxy/auth/email-verification/confirm", { token });
    },
};


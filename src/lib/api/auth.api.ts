import http, { ApiResponse, getRefreshToken } from "./http";
import type { User } from "@/types/api";

export interface AuthTokens {
    access_token: string;
    refresh_token: string;
    requiresTwoFactor?: boolean;
    challengeToken?: string;
}

export interface SignInPayload {
    email: string;
    password: string;
    twoFactorCode?: string;
}

export interface SignUpPayload {
    first_name: string;
    last_name: string;
    email: string;
    password: string;
    username?: string;
}

export const authApi = {
    signIn: async (payload: SignInPayload): Promise<ApiResponse<AuthTokens>> => {
        return http.post("/auth/sign-in", payload);
    },

    signUp: async (payload: SignUpPayload): Promise<ApiResponse<AuthTokens>> => {
        return http.post("/auth/sign-up", payload);
    },

    getMe: async (): Promise<ApiResponse<User>> => {
        return http.get("/users/me");
    },

    logout: async (): Promise<ApiResponse<{ message: string }>> => {
        const refreshToken = getRefreshToken();
        return http.post(
            "/auth/logout",
            {},
            refreshToken
                ? { headers: { Authorization: `Bearer ${refreshToken}` } }
                : undefined
        );
    },

    requestPasswordReset: async (email: string): Promise<ApiResponse<{ message: string }>> => {
        return http.post("/auth/password-reset/request", { email });
    },

    confirmPasswordReset: async (token: string, password: string): Promise<ApiResponse<{ message: string }>> => {
        return http.post("/auth/password-reset/confirm", { token, password });
    },
};


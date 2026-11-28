import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";
import type { ApiResponse } from "@/types/api";

const TOKEN_KEY = "techblog_access_token";
const REFRESH_TOKEN_KEY = "techblog_refresh_token";

export function getAccessToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(TOKEN_KEY);
}

export function getRefreshToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setTokens(accessToken: string, refreshToken?: string): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(TOKEN_KEY, accessToken);
    if (refreshToken) {
        localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
}

export function clearTokens(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function getCsrfToken(): string | null {
    if (typeof document === "undefined") return null;
    const match = document.cookie.match(/(?:^|;\s*)(?:__Host-)?csrf_token=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : null;
}

const http: AxiosInstance = axios.create({
    baseURL: "/api",
    headers: {
        "Content-Type": "application/json",
    },
});

let csrfPromise: Promise<string | null> | null = null;

async function ensureCsrfToken(): Promise<string | null> {
    const existing = getCsrfToken();
    if (existing) return existing;
    if (csrfPromise) return csrfPromise;

    csrfPromise = axios
        .get<ApiResponse<{ csrfToken: string }>>("/api/auth/csrf-token")
        .then((res) => res.data?.data?.csrfToken || getCsrfToken())
        .catch(() => null)
        .finally(() => {
            csrfPromise = null;
        });

    return csrfPromise;
}

http.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token && config.headers && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    const method = (config.method || "get").toUpperCase();
    if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
        const csrfToken = await ensureCsrfToken();
        if (csrfToken && config.headers && !config.headers["x-csrf-token"]) {
            config.headers["x-csrf-token"] = csrfToken;
        }
    }
    return config;
});

let isRefreshing = false;
let failedQueue: Array<{
    resolve: (token: string) => void;
    reject: (err: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null = null) {
    failedQueue.forEach((prom) => {
        if (error) {
            prom.reject(error);
        } else if (token) {
            prom.resolve(token);
        }
    });
    failedQueue = [];
}

http.interceptors.response.use(
    (response) => {
        return response.data;
    },
    async (error: AxiosError<ApiResponse<unknown>>) => {
        const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

        const isAuthEndpoint =
            originalRequest?.url?.includes("/auth/sign-in") ||
            originalRequest?.url?.includes("/auth/sign-up") ||
            originalRequest?.url?.includes("/auth/refresh");

        if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
            const refreshToken = getRefreshToken();
            if (refreshToken) {
                if (isRefreshing) {
                    return new Promise((resolve, reject) => {
                        failedQueue.push({
                            resolve: (token: string) => {
                                if (originalRequest.headers) {
                                    originalRequest.headers.Authorization = `Bearer ${token}`;
                                }
                                resolve(http(originalRequest));
                            },
                            reject,
                        });
                    });
                }

                originalRequest._retry = true;
                isRefreshing = true;

                try {
                    const refreshRes = await axios.post<ApiResponse<{ access_token: string; refresh_token: string }>>(
                        "/api/auth/refresh",
                        {},
                        {
                            headers: {
                                Authorization: `Bearer ${refreshToken}`,
                            },
                        }
                    );
                    const tokens = refreshRes.data?.data;
                    if (tokens?.access_token) {
                        setTokens(tokens.access_token, tokens.refresh_token);
                        processQueue(null, tokens.access_token);
                        if (originalRequest.headers) {
                            originalRequest.headers.Authorization = `Bearer ${tokens.access_token}`;
                        }
                        return http(originalRequest);
                    }
                } catch (refreshError) {
                    processQueue(refreshError, null);
                    clearTokens();
                    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/auth")) {
                        window.location.href = "/auth/sign-in";
                    }
                    return Promise.reject(refreshError);
                } finally {
                    isRefreshing = false;
                }
            } else {
                clearTokens();
                if (typeof window !== "undefined" && !window.location.pathname.startsWith("/auth")) {
                    window.location.href = "/auth/sign-in";
                }
            }
        }

        const apiError = error.response?.data;
        const rawMessage = apiError?.message;
        const message = Array.isArray(rawMessage)
            ? rawMessage.join(", ")
            : rawMessage || error.message || "Request failed";

        return Promise.reject(new Error(message));
    }
);

export default http;
export type { ApiResponse };

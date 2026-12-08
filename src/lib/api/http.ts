import axios, {
    AxiosError,
    AxiosInstance,
    InternalAxiosRequestConfig,
} from "axios";
import type { ApiResponse } from "@/types/api";

const http: AxiosInstance = axios.create({
    baseURL: "/api",
    withCredentials: true,
});

http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const url = config.url || "";
    if (!url.startsWith("/auth/") && !url.startsWith("/proxy/")) {
        config.url = `/proxy${url.startsWith("/") ? url : `/${url}`}`;
    }
    return config;
});

http.interceptors.response.use(
    (response) => response.data,
    (error: AxiosError<ApiResponse<unknown> & { message?: string }>) => {
        const requestUrl = error.config?.url || "";
        if (
            error.response?.status === 401 &&
            requestUrl.startsWith("/proxy") &&
            typeof window !== "undefined" &&
            !window.location.pathname.startsWith("/auth")
        ) {
            window.location.replace("/auth/sign-in");
        }

        const rawMessage = error.response?.data?.message;
        const message = Array.isArray(rawMessage)
            ? rawMessage.join(", ")
            : rawMessage || error.message || "Request failed";
        return Promise.reject(new Error(message));
    },
);

export default http;
export type { ApiResponse };

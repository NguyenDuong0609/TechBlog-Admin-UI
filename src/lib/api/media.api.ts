import http, { ApiResponse } from "./http";

export interface MediaRecord {
    id: string;
    url?: string;
    key?: string;
    filename?: string;
    mimetype?: string;
    size?: number;
    created_at?: string;
}

export const mediaApi = {
    upload: async (file: File): Promise<ApiResponse<{ id: string; url: string; key: string }>> => {
        const formData = new FormData();
        formData.append("file", file);
        return http.post("/media/upload", formData, {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        });
    },

    getById: async (id: string): Promise<ApiResponse<MediaRecord>> =>
        http.get(`/media/${encodeURIComponent(id)}`),

    getDownloadUrl: async (id: string): Promise<ApiResponse<{ url: string }>> =>
        http.get(`/media/${encodeURIComponent(id)}/download`),

    delete: async (id: string): Promise<ApiResponse<{ message?: string }>> =>
        http.delete(`/media/${encodeURIComponent(id)}`),
};


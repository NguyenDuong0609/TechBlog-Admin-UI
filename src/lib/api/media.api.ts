import http, { ApiResponse } from "./http";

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
};


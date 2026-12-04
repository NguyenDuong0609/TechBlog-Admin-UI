import http, { ApiResponse } from "./http";

export type ExternalArticleStatus = "DISCOVERED" | "IMPORTED" | "DRAFT_CREATED";

export interface ContentSource {
    id: string;
    name: string;
    provider: "VIBLO";
    enabled: boolean;
    cronPattern: string | null;
    filters: { q?: string; author?: string };
    lastRunAt: string | null;
    lastError: string | null;
}

export interface ExternalArticle {
    id: string;
    externalId: string;
    articleUrl: string;
    title: string;
    authorName?: string | null;
    description?: string | null;
    publishedAt?: string | null;
    tags?: string[];
    coverImage?: string | null;
    status: ExternalArticleStatus;
    postId?: string | null;
}

export interface VibloArticlePreview {
    externalId: string;
    articleUrl: string;
    title: string;
    authorName: string;
    description: string;
    publishedAt: string | null;
    tags: string[];
    coverImage: string | null;
}

export interface ContentSourcePayload {
    name: string;
    provider: "VIBLO";
    cronPattern?: string | null;
    enabled?: boolean;
    filters?: { q?: string; author?: string };
}

export const contentSourcesApi = {
    getSources: async (): Promise<ApiResponse<ContentSource[]>> => http.get("/content-sources"),
    createSource: async (data: ContentSourcePayload): Promise<ApiResponse<ContentSource>> =>
        http.post("/content-sources", data),
    updateSource: async (id: string, data: Partial<ContentSourcePayload>): Promise<ApiResponse<ContentSource>> =>
        http.patch(`/content-sources/${id}`, data),
    deleteSource: async (id: string): Promise<ApiResponse<void>> => http.delete(`/content-sources/${id}`),
    refreshSource: async (id: string): Promise<ApiResponse<{ jobId: string }>> =>
        http.post(`/content-sources/${id}/refresh`),
    getJobStatus: async (jobId: string): Promise<ApiResponse<{
        id: string;
        state: string;
        progress: number | object;
        failedReason?: string | null;
    }>> => http.get(`/content-sources/jobs/${jobId}`),
    searchViblo: async (params: {
        q?: string;
        author?: string;
        limit?: number;
        offset?: number;
    }): Promise<ApiResponse<{ items: VibloArticlePreview[]; total: number }>> =>
        http.get("/content-sources/viblo/search", {
            params,
        }),
    importVibloArticle: async (data: { externalId: string; articleUrl: string }) =>
        http.post<ApiResponse<ExternalArticle>>("/content-sources/viblo/import", data),
    getArticles: async (params: {
        status?: ExternalArticleStatus;
        offset?: number;
        limit?: number;
    }): Promise<ApiResponse<{ items: ExternalArticle[]; total: number }>> =>
        http.get("/content-sources/articles", { params }),
    createDraft: async (articleId: string) =>
        http.post<ApiResponse<{ id: string }>>(`/content-sources/articles/${articleId}/create-draft`),
};

import http, { ApiResponse } from "@/lib/api/http";
import type {
    FindAllResponse,
    Post,
    PostLevel,
    PostModerationLog,
    PostRevision,
    PostStatus,
} from "@/types/api";

export interface QueryPostsParams {
    status?: PostStatus;
    categoryId?: string;
    tag?: string;
    level?: PostLevel;
    authorId?: string;
    search?: string;
    sort?: "newest" | "oldest" | "popular" | "trending" | "submittedAt_asc" | "submittedAt_desc";
    offset?: number;
    limit?: number;
}

export interface CreatePostPayload {
    title: string;
    slug?: string;
    content: Record<string, unknown> | string;
    excerpt?: string;
    coverImage?: string;
    categoryId?: string;
    tagIds?: string[];
    tagNames?: string[];
    level?: PostLevel;
    metaTitle?: string;
    metaDescription?: string;
}

export type UpdatePostPayload = Partial<CreatePostPayload>;

export const postsApi = {
    getAllAdmin: async (params?: QueryPostsParams): Promise<ApiResponse<FindAllResponse<Post>>> => {
        return http.get("/admin/posts", { params: { limit: 100, offset: 0, ...params } });
    },

    getMyPosts: async (params?: QueryPostsParams): Promise<ApiResponse<FindAllResponse<Post>>> => {
        return http.get("/posts/my", { params: { limit: 100, offset: 0, ...params } });
    },

    getPublic: async (params?: QueryPostsParams): Promise<ApiResponse<FindAllResponse<Post>>> => {
        return http.get("/posts", { params: { limit: 100, offset: 0, ...params } });
    },

    getById: async (id: string): Promise<ApiResponse<Post>> => {
        return http.get(`/posts/${id}`);
    },

    getMyPostById: async (id: string): Promise<ApiResponse<Post>> => {
        return http.get(`/posts/my/${id}`);
    },

    create: async (data: CreatePostPayload): Promise<ApiResponse<Post>> => {
        return http.post("/posts", data);
    },

    update: async (id: string, data: UpdatePostPayload): Promise<ApiResponse<Post>> => {
        return http.patch(`/posts/${id}`, data);
    },

    delete: async (id: string): Promise<ApiResponse<void>> => {
        return http.delete(`/posts/${id}`);
    },

    restore: async (id: string): Promise<ApiResponse<Post>> => {
        return http.post(`/posts/${id}/restore`);
    },

    submit: async (id: string): Promise<ApiResponse<Post>> => {
        return http.post(`/posts/${id}/submit`);
    },

    publish: async (id: string): Promise<ApiResponse<Post>> => {
        return http.post(`/admin/posts/${id}/publish`);
    },

    archive: async (id: string): Promise<ApiResponse<Post>> => {
        return http.post(`/posts/${id}/archive`);
    },

    approve: async (id: string): Promise<ApiResponse<Post>> => {
        return http.post(`/admin/posts/${id}/approve`);
    },

    reject: async (id: string, reason: string): Promise<ApiResponse<Post>> => {
        return http.post(`/admin/posts/${id}/reject`, { reason });
    },

    getPendingCount: async (): Promise<ApiResponse<{ count: number }>> => {
        return http.get("/admin/posts/pending-count");
    },

    getModerationLogs: async (id: string): Promise<ApiResponse<PostModerationLog[]>> => {
        return http.get(`/posts/${id}/moderation-logs`);
    },

    getRevisions: async (id: string): Promise<ApiResponse<PostRevision[]>> => {
        return http.get(`/posts/${id}/revisions`);
    },

    restoreRevision: async (id: string, version: number): Promise<ApiResponse<Post>> => {
        return http.post(`/posts/${id}/revisions/${version}/restore`);
    },

    getPreview: async (id: string): Promise<ApiResponse<Post>> => {
        return http.get(`/posts/${id}/preview`);
    },

    getPreviewByToken: async (token: string): Promise<ApiResponse<Post>> => {
        return http.get(`/posts/preview/${encodeURIComponent(token)}`);
    },

    searchPublic: async (params?: QueryPostsParams): Promise<ApiResponse<FindAllResponse<Post>>> => {
        return http.get("/posts/search", { params: { limit: 20, offset: 0, ...params } });
    },

    getRelated: async (slug: string, limit = 5): Promise<ApiResponse<Post[]>> => {
        return http.get(`/posts/${encodeURIComponent(slug)}/related`, { params: { limit } });
    },

    getSitemap: async (): Promise<ApiResponse<string>> => {
        return http.get("/posts/sitemap.xml");
    },

    toggleReaction: async (id: string, type = "like"): Promise<ApiResponse<{ reacted: boolean; type?: string; reactionCount?: number }>> => {
        return http.post(`/posts/${id}/reactions`, { type });
    },

    getMyReaction: async (id: string): Promise<ApiResponse<{ reacted: boolean; type?: string }>> => {
        return http.get(`/posts/${id}/reactions/me`);
    },

    getReactionCount: async (id: string): Promise<ApiResponse<{ reactionCount: number }>> => {
        return http.get(`/posts/${id}/reactions/count`);
    },

    createPreviewToken: async (id: string): Promise<ApiResponse<{ token: string; expiresAt: string }>> => {
        return http.post(`/posts/${id}/preview-token`);
    },

    schedule: async (id: string, scheduledAt: string): Promise<ApiResponse<Post>> => {
        return http.post(`/admin/posts/${id}/schedule`, { scheduledAt });
    },

    cancelSchedule: async (id: string): Promise<ApiResponse<Post>> => {
        return http.post(`/admin/posts/${id}/cancel-schedule`);
    },
};

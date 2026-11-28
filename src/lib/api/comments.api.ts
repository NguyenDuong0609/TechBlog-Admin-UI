import http, { ApiResponse } from "./http";
import type { CommentNode } from "@/types/api";

export const commentsApi = {
    getPostTree: async (
        postId: string,
        offset = 0,
        limit = 50
    ): Promise<ApiResponse<CommentNode[] | { items: CommentNode[]; total?: number }>> => {
        return http.get(`/comments/posts/${postId}/tree`, { params: { offset, limit } });
    },

    createRoot: async (postId: string, content: string): Promise<ApiResponse<CommentNode>> => {
        return http.post(`/comments/posts/${postId}`, { content });
    },

    reply: async (commentId: string, postId: string, content: string): Promise<ApiResponse<CommentNode>> => {
        return http.post(`/comments/${commentId}/replies`, { postId, content });
    },

    hide: async (commentId: string, reason?: string): Promise<ApiResponse<CommentNode>> => {
        return http.post(`/comments/${commentId}/hide`, { reason });
    },

    delete: async (commentId: string): Promise<ApiResponse<void>> => {
        return http.delete(`/comments/${commentId}`);
    },
};


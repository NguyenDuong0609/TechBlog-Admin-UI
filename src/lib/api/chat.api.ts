import http, { ApiResponse } from "./http";
import type { User } from "@/types/api";

export interface ChatConversation {
    id: string;
    participants?: User[];
    participant?: User;
    lastMessage?: ChatMessage | null;
    unreadCount?: number;
    updated_at?: string;
}

export interface ChatMessage {
    id: string;
    conversationId?: string;
    senderId?: string;
    sender?: User;
    content: string;
    isRead?: boolean;
    created_at?: string;
}

export const chatApi = {
    getConversations: async (): Promise<ApiResponse<ChatConversation[]>> =>
        http.get("/chat/conversations"),

    createConversation: async (participantId: string): Promise<ApiResponse<ChatConversation>> =>
        http.post("/chat/conversations", { participantId }),

    getMessages: async (
        conversationId: string,
        params?: { limit?: number; offset?: number },
    ): Promise<ApiResponse<ChatMessage[] | { items: ChatMessage[]; total?: number }>> =>
        http.get(`/chat/conversations/${conversationId}/messages`, {
            params: { limit: 50, offset: 0, ...params },
        }),

    sendMessage: async (conversationId: string, content: string): Promise<ApiResponse<ChatMessage>> =>
        http.post(`/chat/conversations/${conversationId}/messages`, { content }),

    markAsRead: async (conversationId: string): Promise<ApiResponse<{ success: boolean }>> =>
        http.patch(`/chat/conversations/${conversationId}/read`),
};


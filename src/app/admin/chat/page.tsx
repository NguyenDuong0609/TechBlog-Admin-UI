"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

const FurnitureSupportChatPage = dynamic(
    () => import("@/modules/furniture/pages/SupportChatPage"),
);
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCheck, Loader2, MessageCircle, Plus, Send } from "lucide-react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody, Input, Modal, Select } from "@/components/ui";
import { chatApi, type ChatConversation, type ChatMessage } from "@/lib/api/chat.api";
import { useUserList } from "@/modules/techblog/users/hooks/useUsers";
import { useAuthStore } from "@/store/auth.store";
import { projectQueryKey } from "@/lib/query-keys";
import { toast } from "@/lib/toast";
import { formatDate } from "@/lib/utils";
import { getUserFullName } from "@/types/api";

function getConversationTitle(conv: ChatConversation, currentUserId?: string): string {
    if (conv.participant) return getUserFullName(conv.participant);
    const others = (conv.participants || []).filter((p) => p.id !== currentUserId);
    if (others.length > 0) return others.map((p) => getUserFullName(p)).join(", ");
    return `Conversation ${conv.id.slice(0, 8)}`;
}

function TechBlogChatPage() {
    const queryClient = useQueryClient();
    const currentUser = useAuthStore((s) => s.user);
    const [selectedConvId, setSelectedConvId] = useState<string>("");
    const [messageText, setMessageText] = useState("");
    const [isNewModalOpen, setIsNewModalOpen] = useState(false);
    const [newParticipantId, setNewParticipantId] = useState("");

    const { data: users = [] } = useUserList({ limit: 100 });

    const conversationsQuery = useQuery({
        queryKey: projectQueryKey(["chat", "conversations"]),
        queryFn: async () => (await chatApi.getConversations()).data || [],
        refetchInterval: 15000,
    });

    const conversations = conversationsQuery.data || [];
    const activeConvId = selectedConvId || conversations[0]?.id || "";

    const messagesQuery = useQuery({
        queryKey: projectQueryKey(["chat", "messages", activeConvId]),
        queryFn: async () => {
            const res = await chatApi.getMessages(activeConvId);
            const d = res.data;
            return Array.isArray(d) ? d : d?.items || [];
        },
        enabled: !!activeConvId,
        refetchInterval: 10000,
    });

    const messages: ChatMessage[] = messagesQuery.data || [];

    const createConvMutation = useMutation({
        mutationFn: (participantId: string) => chatApi.createConversation(participantId),
        onSuccess: (res) => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["chat", "conversations"]) });
            if (res.data?.id) setSelectedConvId(res.data.id);
            setIsNewModalOpen(false);
            setNewParticipantId("");
            toast.success("Conversation ready");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to start conversation"),
    });

    const sendMutation = useMutation({
        mutationFn: ({ id, content }: { id: string; content: string }) => chatApi.sendMessage(id, content),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["chat", "messages", activeConvId]) });
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["chat", "conversations"]) });
            setMessageText("");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to send message"),
    });

    const readMutation = useMutation({
        mutationFn: (id: string) => chatApi.markAsRead(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["chat", "conversations"]) });
            toast.success("Marked as read");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to mark as read"),
    });

    const activeConv = conversations.find((c) => c.id === activeConvId);
    const participantOptions = users
        .filter((u) => u.id !== currentUser?.id)
        .map((u) => ({ value: u.id, label: `${getUserFullName(u)} (${u.email})` }));

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Messages"
                description="1-on-1 conversations with authors and team members"
                icon={MessageCircle}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Messages" },
                ]}
                actions={
                    <Button icon={Plus} onClick={() => setIsNewModalOpen(true)}>
                        New Conversation
                    </Button>
                }
            />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-1">
                    <CardBody className="p-0 divide-y divide-slate-100">
                        <div className="px-4 py-3 border-b border-slate-100">
                            <h2 className="text-sm font-semibold text-slate-800">Conversations</h2>
                        </div>
                        {conversationsQuery.isLoading ? (
                            <div className="flex h-40 items-center justify-center">
                                <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                            </div>
                        ) : conversations.length === 0 ? (
                            <p className="p-6 text-sm text-slate-400 text-center">No conversations yet.</p>
                        ) : (
                            <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
                                {conversations.map((conv) => (
                                    <button
                                        key={conv.id}
                                        type="button"
                                        onClick={() => setSelectedConvId(conv.id)}
                                        className={`w-full text-left px-4 py-3 transition hover:bg-slate-50 ${
                                            conv.id === activeConvId ? "bg-indigo-50/70" : ""
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-sm font-semibold text-slate-800 truncate">
                                                {getConversationTitle(conv, currentUser?.id)}
                                            </span>
                                            {Boolean(conv.unreadCount) && (
                                                <Badge variant="primary" size="sm">
                                                    {conv.unreadCount}
                                                </Badge>
                                            )}
                                        </div>
                                        {conv.lastMessage?.content && (
                                            <p className="mt-1 text-xs text-slate-500 truncate">
                                                {conv.lastMessage.content}
                                            </p>
                                        )}
                                    </button>
                                ))}
                            </div>
                        )}
                    </CardBody>
                </Card>

                <Card className="lg:col-span-2">
                    <CardBody className="flex flex-col h-[580px] p-0">
                        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
                            <h2 className="text-sm font-semibold text-slate-800">
                                {activeConv ? getConversationTitle(activeConv, currentUser?.id) : "Select a conversation"}
                            </h2>
                            {activeConvId && (
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    icon={CheckCheck}
                                    isLoading={readMutation.isPending}
                                    onClick={() => readMutation.mutate(activeConvId)}
                                >
                                    Mark Read
                                </Button>
                            )}
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50/40">
                            {!activeConvId ? (
                                <p className="text-sm text-slate-400 text-center py-12">
                                    Choose or start a conversation to view messages.
                                </p>
                            ) : messagesQuery.isLoading ? (
                                <div className="flex h-40 items-center justify-center">
                                    <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                                </div>
                            ) : messages.length === 0 ? (
                                <p className="text-sm text-slate-400 text-center py-12">No messages yet. Say hello!</p>
                            ) : (
                                messages.map((msg) => {
                                    const isMine = (msg.senderId || msg.sender?.id) === currentUser?.id;
                                    return (
                                        <div
                                            key={msg.id}
                                            className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                                        >
                                            <div
                                                className={`max-w-[75%] rounded-xl px-4 py-2.5 text-sm ${
                                                    isMine
                                                        ? "bg-indigo-600 text-white"
                                                        : "bg-white border border-slate-200 text-slate-800"
                                                }`}
                                            >
                                                <p>{msg.content}</p>
                                            </div>
                                            {msg.created_at && (
                                                <span className="mt-1 text-[11px] text-slate-400">
                                                    {formatDate(msg.created_at)}
                                                </span>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        {activeConvId && (
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    if (!messageText.trim()) return;
                                    sendMutation.mutate({ id: activeConvId, content: messageText.trim() });
                                }}
                                className="flex gap-2 p-4 border-t border-slate-100 bg-white"
                            >
                                <Input
                                    placeholder="Type a message..."
                                    value={messageText}
                                    onChange={(e) => setMessageText(e.target.value)}
                                    fullWidth
                                />
                                <Button
                                    type="submit"
                                    icon={Send}
                                    isLoading={sendMutation.isPending}
                                    disabled={!messageText.trim()}
                                >
                                    Send
                                </Button>
                            </form>
                        )}
                    </CardBody>
                </Card>
            </div>

            <Modal
                isOpen={isNewModalOpen}
                onClose={() => setIsNewModalOpen(false)}
                title="Start New Conversation"
            >
                <div className="space-y-4">
                    <Select
                        label="Select User"
                        options={[{ value: "", label: "Choose a user..." }, ...participantOptions]}
                        value={newParticipantId}
                        onChange={(val) => setNewParticipantId(val)}
                        fullWidth
                    />
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={() => setIsNewModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            isLoading={createConvMutation.isPending}
                            disabled={!newParticipantId}
                            onClick={() => createConvMutation.mutate(newParticipantId)}
                        >
                            Start Chat
                        </Button>
                    </div>
                </div>
            </Modal>
        </PageWrapper>
    );
}

export default function ChatPage() {
    const projectId = useAuthStore((s) => s.projectId);
    return projectId === "furniture" ? <FurnitureSupportChatPage /> : <TechBlogChatPage />;
}


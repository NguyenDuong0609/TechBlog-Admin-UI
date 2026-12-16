"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCheck, Loader2, MessageCircle, Search, Send } from "lucide-react";
import { motion } from "framer-motion";
import { fadeInUp } from "@/motion/variants";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody, Input } from "@/components/ui";
import { furnitureApi } from "../api";
import { formatDateTime } from "../format";
import { projectQueryKey } from "@/lib/query-keys";
import { toast } from "@/lib/toast";
import { useAuthStore } from "@/store/auth.store";

interface FurnitureConversation {
    id: number;
    userId?: number;
    user?: { id: number; name?: string | null; email: string };
    unreadCount?: number;
    lastMessage?: { content?: string } | null;
    updatedAt?: string;
}

interface FurnitureMessage {
    id: number;
    senderId?: number;
    content: string;
    createdAt?: string;
}

export default function FurnitureSupportChatPage() {
    const queryClient = useQueryClient();
    const currentUser = useAuthStore((s) => s.user);
    const [selectedConvId, setSelectedConvId] = useState<number | null>(null);
    const [mobileShowChat, setMobileShowChat] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [convFilter, setConvFilter] = useState<"all" | "unread">("all");
    const [messageText, setMessageText] = useState("");
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const conversationsQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "chat", "conversations"]),
        queryFn: async () => {
            const res = await furnitureApi.chat.conversations();
            const d = res.data as unknown;
            if (Array.isArray(d)) return d as FurnitureConversation[];
            if (d && typeof d === "object" && "data" in d) return (d as { data: FurnitureConversation[] }).data;
            if (d && typeof d === "object" && "items" in d) return (d as { items: FurnitureConversation[] }).items;
            return [];
        },
        refetchInterval: 15000,
    });

    const conversations = conversationsQuery.data || [];
    const activeConvId = selectedConvId ?? conversations[0]?.id ?? null;

    const messagesQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "chat", "messages", activeConvId]),
        queryFn: async () => {
            const res = await furnitureApi.chat.messages(activeConvId!, 1, 50);
            const d = res.data as unknown;
            if (Array.isArray(d)) return d as FurnitureMessage[];
            if (d && typeof d === "object" && "data" in d) return (d as { data: FurnitureMessage[] }).data;
            if (d && typeof d === "object" && "items" in d) return (d as { items: FurnitureMessage[] }).items;
            return [];
        },
        enabled: activeConvId !== null,
        refetchInterval: 10000,
    });

    const sendMutation = useMutation({
        mutationFn: ({ id, content }: { id: number; content: string }) =>
            furnitureApi.chat.sendMessage({ conversationId: id, content }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "chat", "messages", activeConvId]) });
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "chat", "conversations"]) });
            setMessageText("");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to send message"),
    });

    const readMutation = useMutation({
        mutationFn: (id: number) => furnitureApi.chat.markRead(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "chat", "conversations"]) });
            toast.success("Marked as read");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to mark as read"),
    });

    const activeConv = conversations.find((c) => c.id === activeConvId);
    const messages = messagesQuery.data || [];

    const filteredConversations = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return conversations.filter((conv) => {
            if (convFilter === "unread" && !(conv.unreadCount && conv.unreadCount > 0)) {
                return false;
            }
            if (!q) return true;
            const title = (conv.user?.name || conv.user?.email || `Conversation #${conv.id}`).toLowerCase();
            const preview = (conv.lastMessage?.content ?? "").toLowerCase();
            return title.includes(q) || preview.includes(q);
        });
    }, [conversations, convFilter, searchQuery]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages.length, activeConvId]);

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Customer Support Chat"
                description="View customer conversations and respond in real time"
                icon={MessageCircle}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/orders" },
                    { label: "Messages" },
                ]}
            />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className={cn("lg:col-span-1", mobileShowChat ? "hidden lg:block" : "block")}>
                    <CardBody className="p-0 divide-y divide-slate-100">
                        <div className="p-3.5 space-y-2.5 border-b border-slate-100">
                            <div className="flex items-center justify-between">
                                <h2 className="text-sm font-semibold text-slate-800">Customer Conversations</h2>
                                <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                                    {(["all", "unread"] as const).map((tab) => (
                                        <button
                                            key={tab}
                                            type="button"
                                            onClick={() => setConvFilter(tab)}
                                            className={cn(
                                                "px-2.5 py-1 rounded-md text-[11px] font-bold capitalize transition-all",
                                                convFilter === tab
                                                    ? "bg-white text-slate-900 shadow-2xs"
                                                    : "text-slate-500 hover:text-slate-700"
                                            )}
                                        >
                                            {tab}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <Input
                                placeholder="Search customers..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                leftIcon={Search}
                                size="sm"
                                fullWidth
                            />
                        </div>
                        {conversationsQuery.isLoading ? (
                            <div className="flex h-40 items-center justify-center">
                                <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                            </div>
                        ) : filteredConversations.length === 0 ? (
                            <p className="p-6 text-sm text-slate-400 text-center">No matching conversations.</p>
                        ) : (
                            <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
                                {filteredConversations.map((conv) => (
                                    <button
                                        key={conv.id}
                                        type="button"
                                        onClick={() => {
                                            setSelectedConvId(conv.id);
                                            setMobileShowChat(true);
                                        }}
                                        className={`w-full text-left px-4 py-3 transition hover:bg-slate-50 ${
                                            conv.id === activeConvId ? "bg-indigo-50/70" : ""
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-sm font-semibold text-slate-800 truncate">
                                                {conv.user?.name || conv.user?.email || `Conversation #${conv.id}`}
                                            </span>
                                            {Boolean(conv.unreadCount) && (
                                                <Badge variant="primary" size="sm">{conv.unreadCount}</Badge>
                                            )}
                                        </div>
                                        {conv.lastMessage?.content && (
                                            <p className="mt-1 text-xs text-slate-500 truncate">{conv.lastMessage.content}</p>
                                        )}
                                    </button>
                                ))}
                            </div>
                        )}
                    </CardBody>
                </Card>

                <Card className={cn("lg:col-span-2", mobileShowChat ? "block" : "hidden lg:block")}>
                    <CardBody className="flex flex-col h-[580px] p-0">
                        <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-100">
                            <div className="flex items-center gap-2 min-w-0">
                                <button
                                    type="button"
                                    onClick={() => setMobileShowChat(false)}
                                    className="lg:hidden inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    <ArrowLeft size={14} />
                                    Quay lại danh sách
                                </button>
                                <h2 className="text-sm font-semibold text-slate-800 truncate">
                                    {activeConv
                                        ? activeConv.user?.name || activeConv.user?.email || `Conversation #${activeConv.id}`
                                        : "Select a conversation"}
                                </h2>
                            </div>
                            {activeConvId !== null && (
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
                            {activeConvId === null ? (
                                <p className="text-sm text-slate-400 text-center py-12">Select a conversation to inspect messages.</p>
                            ) : messagesQuery.isLoading ? (
                                <div className="flex h-40 items-center justify-center">
                                    <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                                </div>
                            ) : messages.length === 0 ? (
                                <p className="text-sm text-slate-400 text-center py-12">No messages yet.</p>
                            ) : (
                                <>
                                    {messages.map((msg) => {
                                        const isMine = String(msg.senderId ?? "") === String(currentUser?.id ?? "");
                                        return (
                                            <motion.div
                                                key={msg.id}
                                                variants={fadeInUp}
                                                initial="initial"
                                                animate="animate"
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
                                                {msg.createdAt && (
                                                    <span className="mt-1 text-[11px] text-slate-400">
                                                        {formatDateTime(msg.createdAt)}
                                                    </span>
                                                )}
                                            </motion.div>
                                        );
                                    })}
                                    <div ref={messagesEndRef} />
                                </>
                            )}
                        </div>

                        {activeConvId !== null && (
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    if (!messageText.trim()) return;
                                    sendMutation.mutate({ id: activeConvId, content: messageText.trim() });
                                }}
                                className="flex gap-2 p-4 border-t border-slate-100 bg-white"
                            >
                                <Input
                                    placeholder="Reply to customer..."
                                    value={messageText}
                                    onChange={(e) => setMessageText(e.target.value)}
                                    fullWidth
                                />
                                <Button type="submit" icon={Send} isLoading={sendMutation.isPending} disabled={!messageText.trim()}>
                                    Send
                                </Button>
                            </form>
                        )}
                    </CardBody>
                </Card>
            </div>
        </PageWrapper>
    );
}


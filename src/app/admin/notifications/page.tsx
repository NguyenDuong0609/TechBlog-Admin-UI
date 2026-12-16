"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Check, CheckCheck, Sliders, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { listItem } from "@/motion/variants";
import { cn } from "@/lib/utils";
import { notificationsApi, type NotificationPreference } from "@/modules/techblog/notifications/api";
import { furnitureApi } from "@/modules/furniture/api";
import { useAuthStore } from "@/store/auth.store";
import { projectQueryKey } from "@/lib/query-keys";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody } from "@/components/ui";
import { toast } from "@/lib/toast";

const DEFAULT_NOTIFICATION_TYPES = [
    "NEW_POST_FROM_FOLLOWING",
    "POST_APPROVED",
    "POST_REJECTED",
    "POST_SUBMITTED",
    "NEW_COMMENT",
    "COMMENT_REPLY",
    "COMMENT_MENTION",
    "NEW_MESSAGE",
];

export default function NotificationsPage() {
    const queryClient = useQueryClient();
    const projectId = useAuthStore((s) => s.projectId);
    const isFurniture = projectId === "furniture";
    const [activeTab, setActiveTab] = useState<"list" | "preferences">("list");
    const [filterMode, setFilterMode] = useState<"all" | "unread">("all");

    const { data: notifications = [], isLoading, isError } = useQuery({
        queryKey: projectQueryKey(["notifications", "page"]),
        queryFn: async () => {
            if (isFurniture) {
                const res = await furnitureApi.notifications.list();
                const d = res.data as unknown;
                if (Array.isArray(d)) return d;
                if (d && typeof d === "object" && "items" in d) return (d as { items: unknown[] }).items;
                if (d && typeof d === "object" && "data" in d) return (d as { data: unknown[] }).data;
                return [];
            }
            const response = await notificationsApi.list({ limit: 50, offset: 0 });
            return response.data?.items ?? [];
        },
    });

    const { data: preferences = [], isLoading: prefsLoading } = useQuery<NotificationPreference[]>({
        queryKey: projectQueryKey(["notifications", "preferences"]),
        queryFn: async () => (await notificationsApi.getPreferences()).data ?? [],
        enabled: activeTab === "preferences" && !isFurniture,
    });

    const markReadMutation = useMutation({
        mutationFn: async (id: string) => {
            if (isFurniture) {
                await furnitureApi.notifications.markRead(id);
            } else {
                await notificationsApi.markAsRead(id);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["notifications"]) });
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to mark as read"),
    });

    const markAllMutation = useMutation({
        mutationFn: async () => {
            if (isFurniture) {
                await furnitureApi.notifications.markAllRead();
            } else {
                await notificationsApi.markAllAsRead();
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["notifications"]) });
            toast.success("All notifications marked as read");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to mark all as read"),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: string) => notificationsApi.remove(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["notifications"]) });
            toast.success("Notification deleted");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to delete notification"),
    });

    const updatePrefMutation = useMutation({
        mutationFn: (payload: { type: string; inAppEnabled?: boolean; emailEnabled?: boolean }) =>
            notificationsApi.updatePreference(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["notifications", "preferences"]) });
            toast.success("Preference updated");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to update preference"),
    });

    const mergedPrefs: NotificationPreference[] = DEFAULT_NOTIFICATION_TYPES.map((type) => {
        const existing = preferences.find((p) => p.type === type);
        return existing ?? { type, inAppEnabled: true, emailEnabled: true };
    });
    for (const p of preferences) {
        if (!mergedPrefs.some((m) => m.type === p.type)) {
            mergedPrefs.push(p);
        }
    }

    const unreadCount = useMemo(
        () => notifications.filter((n) => !n.isRead).length,
        [notifications],
    );

    const visibleNotifications = useMemo(
        () => (filterMode === "unread" ? notifications.filter((n) => !n.isRead) : notifications),
        [notifications, filterMode],
    );

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Notifications"
                description="Manage account notifications and delivery preferences."
                icon={Bell}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Notifications" },
                ]}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={unreadCount > 0 ? "primary" : "default"} className="tabular-nums">
                            {unreadCount} chưa đọc
                        </Badge>
                        {!isFurniture && (
                            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                                <button
                                    type="button"
                                    onClick={() => setActiveTab("list")}
                                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition ${
                                        activeTab === "list"
                                            ? "bg-indigo-600 text-white"
                                            : "text-slate-600 hover:bg-slate-50"
                                    }`}
                                >
                                    Notifications
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab("preferences")}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition ${
                                        activeTab === "preferences"
                                            ? "bg-indigo-600 text-white"
                                            : "text-slate-600 hover:bg-slate-50"
                                    }`}
                                >
                                    <Sliders size={13} />
                                    Preferences
                                </button>
                            </div>
                        )}
                        {activeTab === "list" && notifications.some((n) => !n.isRead) && (
                            <Button
                                size="sm"
                                variant="secondary"
                                icon={CheckCheck}
                                isLoading={markAllMutation.isPending}
                                onClick={() => markAllMutation.mutate()}
                            >
                                Mark All Read
                            </Button>
                        )}
                    </div>
                }
            />

            {activeTab === "list" ? (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3 bg-slate-50/50">
                        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                            <button
                                type="button"
                                onClick={() => setFilterMode("all")}
                                className={cn(
                                    "px-3 py-1 text-xs font-semibold rounded-md transition",
                                    filterMode === "all"
                                        ? "bg-indigo-600 text-white"
                                        : "text-slate-600 hover:bg-slate-50",
                                )}
                            >
                                Tất cả ({notifications.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setFilterMode("unread")}
                                className={cn(
                                    "px-3 py-1 text-xs font-semibold rounded-md transition tabular-nums",
                                    filterMode === "unread"
                                        ? "bg-indigo-600 text-white"
                                        : "text-slate-600 hover:bg-slate-50",
                                )}
                            >
                                Chưa đọc ({unreadCount})
                            </button>
                        </div>
                    </div>
                    {isLoading ? (
                        <p className="p-6 text-sm text-slate-500">Loading notifications...</p>
                    ) : isError ? (
                        <p className="p-6 text-sm text-red-600">Could not load notifications.</p>
                    ) : visibleNotifications.length === 0 ? (
                        <p className="p-6 text-sm text-slate-500">
                            {filterMode === "unread" ? "Không có thông báo chưa đọc." : "You are all caught up."}
                        </p>
                    ) : (
                        <ul className="divide-y divide-slate-100">
                            <AnimatePresence initial={false}>
                                {visibleNotifications.map((item) => (
                                    <motion.li
                                        key={item.id}
                                        layout
                                        variants={listItem}
                                        initial="initial"
                                        animate="animate"
                                        exit="exit"
                                        className={`flex items-start justify-between gap-4 px-5 py-4 ${
                                            item.isRead ? "bg-white" : "bg-indigo-50/40"
                                        }`}
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="text-sm font-semibold text-slate-800">{item.title}</p>
                                                {!item.isRead && (
                                                    <Badge variant="primary" size="sm">
                                                        Unread
                                                    </Badge>
                                                )}
                                            </div>
                                            {item.message && (
                                                <p className="mt-1 text-sm text-slate-500">{item.message}</p>
                                            )}
                                            <time className="mt-2 block text-xs text-slate-400">
                                                {new Date(item.created_at).toLocaleString()}
                                            </time>
                                        </div>
                                        <div className="flex items-center gap-1 shrink-0">
                                            {!item.isRead && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    title="Mark as read"
                                                    onClick={() => markReadMutation.mutate(item.id)}
                                                >
                                                    <Check size={15} className="text-emerald-600" />
                                                </Button>
                                            )}
                                            {!isFurniture && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    title="Delete notification"
                                                    className="text-red-500 hover:bg-red-50"
                                                    onClick={() => deleteMutation.mutate(item.id)}
                                                >
                                                    <Trash2 size={15} />
                                                </Button>
                                            )}
                                        </div>
                                    </motion.li>
                                ))}
                            </AnimatePresence>
                        </ul>
                    )}
                </div>
            ) : (
                <Card>
                    <CardBody>
                        {prefsLoading ? (
                            <p className="text-sm text-slate-500">Loading preferences...</p>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {mergedPrefs.map((pref) => (
                                    <div
                                        key={pref.type}
                                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5"
                                    >
                                        <div>
                                            <p className="text-sm font-medium text-slate-800">{pref.type}</p>
                                        </div>
                                        <div className="flex items-center gap-6">
                                            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={pref.inAppEnabled}
                                                    onChange={(e) =>
                                                        updatePrefMutation.mutate({
                                                            type: pref.type,
                                                            inAppEnabled: e.target.checked,
                                                        })
                                                    }
                                                    className="rounded border-slate-300 text-indigo-600"
                                                />
                                                In-App
                                            </label>
                                            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={pref.emailEnabled}
                                                    onChange={(e) =>
                                                        updatePrefMutation.mutate({
                                                            type: pref.type,
                                                            emailEnabled: e.target.checked,
                                                        })
                                                    }
                                                    className="rounded border-slate-300 text-indigo-600"
                                                />
                                                Email
                                            </label>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardBody>
                </Card>
            )}
        </PageWrapper>
    );
}

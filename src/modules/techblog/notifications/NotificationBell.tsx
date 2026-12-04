"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { notificationsApi } from "./api";
import { projectQueryKey } from "@/lib/query-keys";

export default function NotificationBell() {
    const [open, setOpen] = useState(false);
    const queryClient = useQueryClient();
    const user = useAuthStore((state) => state.user);

    const { data: unreadData } = useQuery({
        queryKey: projectQueryKey(["notifications", "unread-count"]),
        queryFn: async () => {
            const response = await notificationsApi.getUnreadCount();
            return response.data?.unreadCount ?? 0;
        },
        enabled: !!user,
        refetchInterval: 30000,
    });

    const { data: listData } = useQuery({
        queryKey: projectQueryKey(["notifications", "list"]),
        queryFn: async () => {
            const response = await notificationsApi.list({ limit: 10, offset: 0 });
            return response.data?.items || [];
        },
        enabled: !!user && open,
    });

    const markReadMutation = useMutation({
        mutationFn: (id: string) => notificationsApi.markAsRead(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["notifications"]) });
        },
    });

    const markAllMutation = useMutation({
        mutationFn: () => notificationsApi.markAllAsRead(),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["notifications"]) });
        },
    });

    const unreadCount = unreadData ?? 0;
    const items = listData ?? [];

    return (
        <div className="relative">
            <button
                type="button"
                onClick={() => setOpen((value) => !value)}
                className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
                aria-label="Notifications"
            >
                <Bell size={18} />
                {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-slate-200 z-50 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100">
                        <span className="text-xs font-bold text-slate-700">Notifications</span>
                        {unreadCount > 0 && (
                            <button
                                type="button"
                                onClick={() => markAllMutation.mutate()}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-700"
                            >
                                <CheckCheck size={13} /> Mark all read
                            </button>
                        )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                        {items.length === 0 ? (
                            <p className="p-4 text-xs text-slate-400 text-center">No notifications</p>
                        ) : (
                            items.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => {
                                        if (!item.isRead) markReadMutation.mutate(item.id);
                                    }}
                                    className={cn(
                                        "w-full text-left px-4 py-2.5 hover:bg-slate-50 transition-colors",
                                        !item.isRead && "bg-indigo-50/40",
                                    )}
                                >
                                    <p className="text-xs font-semibold text-slate-800">{item.title}</p>
                                    {item.message && (
                                        <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{item.message}</p>
                                    )}
                                    <p className="text-[10px] text-slate-400 mt-1">
                                        {new Date(item.created_at).toLocaleString()}
                                    </p>
                                </button>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

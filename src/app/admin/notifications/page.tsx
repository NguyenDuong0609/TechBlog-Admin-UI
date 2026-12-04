"use client";

import { useQuery } from "@tanstack/react-query";
import { notificationsApi } from "@/modules/techblog/notifications/api";
import { projectQueryKey } from "@/lib/query-keys";

export default function NotificationsPage() {
    const { data: notifications = [], isLoading, isError } = useQuery({
        queryKey: projectQueryKey(["notifications", "page"]),
        queryFn: async () => {
            const response = await notificationsApi.list({ limit: 50, offset: 0 });
            return response.data?.items ?? [];
        },
    });

    return (
        <section className="space-y-5">
            <header>
                <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
                <p className="mt-1 text-sm text-slate-500">Recent updates for your account.</p>
            </header>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                {isLoading ? (
                    <p className="p-6 text-sm text-slate-500">Loading notifications...</p>
                ) : isError ? (
                    <p className="p-6 text-sm text-red-600">Could not load notifications.</p>
                ) : notifications.length === 0 ? (
                    <p className="p-6 text-sm text-slate-500">You are all caught up.</p>
                ) : (
                    <ul className="divide-y divide-slate-100">
                        {notifications.map((item) => (
                            <li key={item.id} className="px-5 py-4">
                                <p className="text-sm font-semibold text-slate-800">{item.title}</p>
                                {item.message && <p className="mt-1 text-sm text-slate-500">{item.message}</p>}
                                <time className="mt-2 block text-xs text-slate-400">
                                    {new Date(item.created_at).toLocaleString()}
                                </time>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
}

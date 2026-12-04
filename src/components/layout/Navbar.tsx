"use client";


import { projectQueryKey } from "@/lib/query-keys";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { useSidebar } from "@/hooks/useSidebar";
import { Avatar, Dropdown, Input } from "@/components/ui";
import { useAuthStore } from "@/store/auth.store";
import { authApi } from "@/lib/api/auth.api";
import { dashboardApi } from "@/lib/api/dashboard.api";
import { notificationsApi } from "@/lib/api/notifications.api";
import { getUserFullName, getUserRoleName } from "@/types/api";
import {
    Menu,
    Search,
    LogOut,
    ChevronDown,
    ShieldAlert,
    CheckCircle,
    Bell,
    CheckCheck,
} from "lucide-react";

/**
 * System Health indicator connected to GET /health
 */
function SystemHealthIndicator() {
    const { data: health, isError } = useQuery({
        queryKey: projectQueryKey(["system-health"]),
        queryFn: async () => {
            const res = await dashboardApi.getHealth();
            return res.data;
        },
        refetchInterval: 30000,
        retry: 1,
    });

    const isHealthy = !isError && health?.status === "ok";

    return (
        <div className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all duration-300",
            !isHealthy
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : "bg-emerald-50 text-emerald-700 border-emerald-200"
        )}>
            {!isHealthy ? (
                <ShieldAlert size={14} className="text-amber-600" />
            ) : (
                <CheckCircle size={14} className="text-emerald-600" />
            )}
            <span className="text-[10px] font-black uppercase tracking-wider">
                {isHealthy ? "API Connected" : "API Offline"}
            </span>
        </div>
    );
}

/**
 * User profile dropdown component
 */
function UserDropdown() {
    const router = useRouter();
    const { user, logout } = useAuthStore();
    const queryClient = useQueryClient();
    const fullName = getUserFullName(user);
    const roleName = getUserRoleName(user?.role);

    const handleSignOut = async () => {
        try {
            await authApi.logout();
        } catch {
            // Ignore errors on sign out
        } finally {
            queryClient.clear();
            logout();
            router.replace("/auth/sign-in");
        }
    };

    const userMenuItems = [
        { label: "Sign out", icon: LogOut, danger: true, onClick: handleSignOut },
    ];

    return (
        <Dropdown
            trigger={
                <button
                    className={cn(
                        "flex items-center gap-3 p-1.5 pr-3 rounded-xl",
                        "hover:bg-slate-100",
                        "transition-colors duration-200"
                    )}
                >
                    <Avatar
                        name={fullName}
                        src={user?.avatar}
                        size="sm"
                        status="online"
                    />
                    <div className="hidden md:block text-left">
                        <p className="text-sm font-medium text-slate-700">{fullName}</p>
                        <p className="text-xs text-slate-500">{roleName}</p>
                    </div>
                    <ChevronDown size={16} className="hidden md:block text-slate-400" />
                </button>
            }
            items={userMenuItems}
        />
    );
}

/**
 * Search input component for navbar
 */
function SearchInput() {
    const router = useRouter();
    const [query, setQuery] = useState("");

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter" && query.trim()) {
            router.push(`/admin/posts?search=${encodeURIComponent(query.trim())}`);
        }
    };

    return (
        <div className="hidden md:block relative max-w-xs">
            <Input
                type="search"
                placeholder="Search posts..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                leftIcon={Search}
                size="sm"
                className="bg-slate-50 border-transparent focus:bg-white"
            />
        </div>
    );
}

function NotificationBell() {
    const [open, setOpen] = useState(false);
    const queryClient = useQueryClient();
    const user = useAuthStore((s) => s.user);

    const { data: unreadData } = useQuery({
        queryKey: projectQueryKey(["notifications", "unread-count"]),
        queryFn: async () => {
            const res = await notificationsApi.getUnreadCount();
            return res.data?.unreadCount ?? 0;
        },
        enabled: !!user,
        refetchInterval: 30000,
    });

    const { data: listData } = useQuery({
        queryKey: projectQueryKey(["notifications", "list"]),
        queryFn: async () => {
            const res = await notificationsApi.list({ limit: 10, offset: 0 });
            return res.data?.items || [];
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
                onClick={() => setOpen((v) => !v)}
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
                                        !item.isRead && "bg-indigo-50/40"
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

/**
 * Top navbar component
 * Contains search, system health, and user profile
 */
export function Navbar() {
    const { toggleOpen } = useSidebar();
    const projectId = useAuthStore((state) => state.projectId);
    const projectName = projectId === "furniture" ? "Furniture" : "TechBlog";

    return (
        <header
            className={cn(
                "sticky top-0 z-30",
                "bg-white/80 backdrop-blur-md",
                "border-b border-slate-200/60",
                "px-4 lg:px-6 py-3"
            )}
        >
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <button
                        onClick={toggleOpen}
                        className={cn(
                            "lg:hidden p-2 rounded-lg",
                            "text-slate-500 hover:text-slate-700",
                            "hover:bg-slate-100",
                            "transition-colors duration-200"
                        )}
                    >
                        <Menu size={20} />
                    </button>

                    {projectId === "techblog" && <SearchInput />}
                </div>

                <div className="flex items-center gap-2">
                    <span className="hidden sm:inline text-xs font-semibold text-slate-500">
                        {projectName}
                    </span>
                    <div className="hidden lg:block mr-2">
                        <SystemHealthIndicator />
                    </div>

                    {projectId === "techblog" && <NotificationBell />}

                    <div className="w-px h-8 bg-slate-200 mx-2 hidden sm:block" />

                    <UserDropdown />
                </div>
            </div>
        </header>
    );
}

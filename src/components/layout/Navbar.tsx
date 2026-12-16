"use client";

import { projectQueryKey } from "@/lib/query-keys";
import React, { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { useSidebar } from "@/hooks/useSidebar";
import { Avatar, Dropdown, Input } from "@/components/ui";
import { useAuthStore } from "@/store/auth.store";
import { authApi } from "@/lib/api/auth.api";
import { projectSessionApi } from "@/lib/api/project-session.api";
import { dashboardApi } from "@/lib/api/dashboard.api";
import { getUserFullName, getUserRoleName } from "@/types/api";
import {
    Menu,
    Search,
    LogOut,
    ChevronDown,
    ShieldAlert,
    CheckCircle,
    User as UserIcon,
    Settings,
} from "lucide-react";

const NotificationBell = dynamic(
    () => import("@/modules/techblog/notifications/NotificationBell"),
);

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
        <div
            className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all duration-300",
                !isHealthy
                    ? "bg-amber-50 text-amber-700 border-amber-200"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200",
            )}
        >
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
    const { user, modules, logout } = useAuthStore();
    const queryClient = useQueryClient();
    const fullName = getUserFullName(user);
    const roleName = getUserRoleName(user?.role);

    const handleSignOut = async () => {
        try {
            await authApi.logout();
        } catch (error) {
            console.error("Unable to notify the project API about logout", error);
        } finally {
            await projectSessionApi.clear();
            queryClient.clear();
            logout();
            router.replace("/auth/sign-in");
        }
    };

    const navItems = [
        ...(modules.includes("profile")
            ? [
                  {
                      label: "Profile",
                      icon: UserIcon,
                      onClick: () => router.push("/admin/profile"),
                  },
              ]
            : []),
        ...(modules.includes("settings")
            ? [
                  {
                      label: "Settings",
                      icon: Settings,
                      onClick: () => router.push("/admin/settings"),
                  },
              ]
            : []),
    ];

    const userMenuItems = [
        ...navItems,
        ...(navItems.length > 0 ? [{ label: "", divider: true }] : []),
        { label: "Sign out", icon: LogOut, danger: true, onClick: handleSignOut },
    ];

    return (
        <Dropdown
            trigger={
                <button
                    className={cn(
                        "flex items-center gap-3 p-1.5 pr-3 rounded-xl",
                        "hover:bg-slate-100",
                        "transition-colors duration-200",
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
 * Search input component for navbar (site-aware + Cmd/Ctrl+K focus)
 */
function SearchInput() {
    const router = useRouter();
    const projectId = useAuthStore((s) => s.projectId);
    const [query, setQuery] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);

    const isFurniture = projectId === "furniture";
    const placeholder = isFurniture ? "Search products..." : "Search posts...";
    const targetRoute = isFurniture ? "/admin/products" : "/admin/posts";

    useEffect(() => {
        const handleGlobalKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                inputRef.current?.focus();
            }
        };
        window.addEventListener("keydown", handleGlobalKeyDown);
        return () => window.removeEventListener("keydown", handleGlobalKeyDown);
    }, []);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter" && query.trim()) {
            router.push(`${targetRoute}?search=${encodeURIComponent(query.trim())}`);
        }
    };

    return (
        <div className="hidden md:block relative w-64">
            <Input
                ref={inputRef}
                type="search"
                placeholder={placeholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                leftIcon={Search}
                size="sm"
                fullWidth
                className="bg-slate-100 border border-slate-300 focus:bg-white pr-12"
            />
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-400 shadow-2xs">
                ⌘K
            </kbd>
        </div>
    );
}

/**
 * Top navbar component
 * Contains search, system health, and user profile
 */
export function Navbar() {
    const { toggleOpen } = useSidebar();
    const { projectId, modules } = useAuthStore();
    const projectName = projectId === "furniture" ? "Furniture" : "TechBlog";

    return (
        <header
            className={cn(
                "sticky top-0 z-30",
                "bg-white/85 backdrop-blur-md",
                "border-b border-slate-300 shadow-xs",
                "px-4 lg:px-6 py-3",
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
                            "transition-colors duration-200",
                        )}
                        aria-label="Open navigation"
                    >
                        <Menu size={20} />
                    </button>

                    <SearchInput />
                </div>

                <div className="flex items-center gap-2">
                    <span className="hidden sm:inline text-xs font-semibold text-slate-500">
                        {projectName}
                    </span>
                    <div className="hidden lg:block mr-2">
                        <SystemHealthIndicator />
                    </div>

                    {modules.includes("notifications") && <NotificationBell />}

                    <div className="w-px h-8 bg-slate-200 mx-2 hidden sm:block" />

                    <UserDropdown />
                </div>
            </div>
        </header>
    );
}

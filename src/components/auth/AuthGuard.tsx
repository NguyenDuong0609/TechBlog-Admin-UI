"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import { authApi } from "@/lib/api/auth.api";
import type { ProjectId } from "@/modules/project-modules";
import {
    canAccessModule,
    getModuleForPath,
} from "@/modules/registry";
import { useQueryClient } from "@tanstack/react-query";

export function AuthGuard({
    children,
    projectId,
}: {
    children: React.ReactNode;
    projectId: ProjectId;
}) {
    const router = useRouter();
    const pathname = usePathname();
    const { user, hasHydrated, setAuth, logout } = useAuthStore();
    const queryClient = useQueryClient();
    const [checking, setChecking] = useState(true);

    useEffect(() => {
        if (!hasHydrated) return;

        let cancelled = false;
        authApi
            .getMe()
            .then((res) => {
                if (!cancelled) {
                    if (useAuthStore.getState().projectId !== projectId) {
                        queryClient.clear();
                    }
                    setAuth(res.data, projectId);
                    setChecking(false);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    queryClient.clear();
                    logout();
                    router.replace("/auth/sign-in");
                }
            });

        return () => {
            cancelled = true;
        };
    }, [hasHydrated, projectId, router, setAuth, logout, queryClient]);

    useEffect(() => {
        if (checking || !user) return;
        const matchedModule = getModuleForPath(pathname);
        const isPublicAdminRoute = pathname === "/admin/forbidden";
        const isAllowed =
            isPublicAdminRoute ||
            (!!matchedModule &&
                canAccessModule(projectId, matchedModule, user.permissions));
        if (pathname.startsWith("/admin") && !isAllowed) {
            router.replace("/admin/forbidden");
        }
    }, [checking, pathname, projectId, router, user]);

    const matchedModule = getModuleForPath(pathname);
    const isPublicAdminRoute = pathname === "/admin/forbidden";
    const isAllowed =
        isPublicAdminRoute ||
        (!!matchedModule &&
            !!user &&
            canAccessModule(projectId, matchedModule, user.permissions));
    if (!hasHydrated || checking || (pathname.startsWith("/admin") && !isAllowed)) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                    <p className="text-sm font-medium text-slate-500">Verifying session...</p>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}


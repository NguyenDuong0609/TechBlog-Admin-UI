"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import { getAccessToken } from "@/lib/api/http";
import { authApi } from "@/lib/api/auth.api";

export function AuthGuard({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const { user, hasHydrated, setUser, logout } = useAuthStore();
    const [checking, setChecking] = useState(true);

    useEffect(() => {
        if (!hasHydrated) return;

        const token = getAccessToken();
        if (!token) {
            logout();
            router.replace("/auth/sign-in");
            return;
        }

        if (user) {
            setChecking(false);
            return;
        }

        let cancelled = false;
        authApi
            .getMe()
            .then((res) => {
                if (!cancelled) {
                    setUser(res.data);
                    setChecking(false);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    logout();
                    router.replace("/auth/sign-in");
                }
            });

        return () => {
            cancelled = true;
        };
    }, [hasHydrated, user, router, setUser, logout]);

    if (!hasHydrated || checking) {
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


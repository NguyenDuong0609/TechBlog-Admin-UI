"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";

/**
 * Footer component for the admin layout
 */
export function Footer() {
    const currentYear = new Date().getFullYear();
    const projectId = useAuthStore((s) => s.projectId);
    const siteName = projectId === "furniture" ? "Furniture Commerce" : "TechBlog Editorial";
    const envLabel = process.env.NODE_ENV === "production" ? "Production" : "Workspace";

    return (
        <footer
            className={cn(
                "mt-auto py-4 px-6",
                "border-t border-slate-300",
                "bg-white/85 backdrop-blur-md",
            )}
        >
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                    © {currentYear}{" "}
                    <span className="font-semibold text-slate-700">{siteName}</span>
                    {" · "}Admin Control Plane
                </p>
                <div className="flex items-center gap-2">
                    <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        v1.0
                    </span>
                    <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        {envLabel}
                    </span>
                </div>
            </div>
        </footer>
    );
}

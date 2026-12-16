"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "./Skeleton";

export type GlassStatTone =
    | "emerald"
    | "indigo"
    | "amber"
    | "sky"
    | "rose"
    | "violet";

const TONE_STYLES: Record<
    GlassStatTone,
    {
        card: string;
        label: string;
        iconBox: string;
        divider: string;
        footerText: string;
        badge: string;
    }
> = {
    emerald: {
        card: "bg-gradient-to-br from-white/85 via-emerald-50/75 to-emerald-100/70 border-emerald-300",
        label: "text-emerald-900/75",
        iconBox: "bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-emerald-400/80",
        divider: "border-emerald-200/90 bg-emerald-50/45",
        footerText: "text-emerald-900/85",
        badge: "bg-emerald-100/90 text-emerald-800 border-emerald-300",
    },
    indigo: {
        card: "bg-gradient-to-br from-white/85 via-indigo-50/75 to-indigo-100/70 border-indigo-300",
        label: "text-indigo-900/75",
        iconBox: "bg-gradient-to-br from-indigo-500 to-blue-600 text-white border-indigo-400/80",
        divider: "border-indigo-200/90 bg-indigo-50/45",
        footerText: "text-indigo-900/85",
        badge: "bg-indigo-100/90 text-indigo-800 border-indigo-300",
    },
    amber: {
        card: "bg-gradient-to-br from-white/85 via-amber-50/75 to-amber-100/70 border-amber-300",
        label: "text-amber-900/75",
        iconBox: "bg-gradient-to-br from-amber-500 to-orange-600 text-white border-amber-400/80",
        divider: "border-amber-200/90 bg-amber-50/45",
        footerText: "text-amber-900/85",
        badge: "bg-amber-100/90 text-amber-900 border-amber-300",
    },
    sky: {
        card: "bg-gradient-to-br from-white/85 via-sky-50/75 to-sky-100/70 border-sky-300",
        label: "text-sky-900/75",
        iconBox: "bg-gradient-to-br from-sky-500 to-blue-600 text-white border-sky-400/80",
        divider: "border-sky-200/90 bg-sky-50/45",
        footerText: "text-sky-900/85",
        badge: "bg-sky-100/90 text-sky-800 border-sky-300",
    },
    rose: {
        card: "bg-gradient-to-br from-white/85 via-rose-50/75 to-rose-100/70 border-rose-300",
        label: "text-rose-900/75",
        iconBox: "bg-gradient-to-br from-rose-500 to-pink-600 text-white border-rose-400/80",
        divider: "border-rose-200/90 bg-rose-50/45",
        footerText: "text-rose-900/85",
        badge: "bg-rose-100/90 text-rose-800 border-rose-300",
    },
    violet: {
        card: "bg-gradient-to-br from-white/85 via-violet-50/75 to-violet-100/70 border-violet-300",
        label: "text-violet-900/75",
        iconBox: "bg-gradient-to-br from-violet-500 to-purple-600 text-white border-violet-400/80",
        divider: "border-violet-200/90 bg-violet-50/45",
        footerText: "text-violet-900/85",
        badge: "bg-violet-100/90 text-violet-800 border-violet-300",
    },
};

export interface GlassStatCardProps {
    label: string;
    value: React.ReactNode;
    icon?: LucideIcon | React.ElementType;
    iconNode?: React.ReactNode;
    tone: GlassStatTone;
    footer?: React.ReactNode;
    badge?: React.ReactNode;
    loading?: boolean;
    className?: string;
}

/**
 * Creative Tim-inspired Transparent Frosted Glass KPI Stat Card
 * Top: uppercase label + tabular-nums value on left, floating gradient icon box on right
 * Bottom: crisp tone-matched divider + status/description/delta line
 */
export function GlassStatCard({
    label,
    value,
    icon: Icon,
    iconNode,
    tone,
    footer,
    badge,
    loading = false,
    className,
}: GlassStatCardProps) {
    const styles = TONE_STYLES[tone];

    return (
        <div
            className={cn(
                "relative overflow-hidden rounded-2xl border backdrop-blur-md",
                "shadow-[inset_0_1px_0_0_rgba(255,255,255,0.9),0_4px_16px_-4px_rgba(15,23,42,0.08)]",
                "transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.95),0_10px_24px_-6px_rgba(15,23,42,0.12)]",
                styles.card,
                className,
            )}
        >
            {/* Top-corner glass reflection */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 -left-10 h-28 w-44 rounded-full bg-white/50 blur-xl"
            />

            {/* Top Section */}
            <div className="relative z-10 p-5 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1.5">
                    <p
                        className={cn(
                            "text-[11px] font-bold uppercase tracking-wider truncate",
                            styles.label,
                        )}
                    >
                        {label}
                    </p>
                    {loading ? (
                        <Skeleton className="h-8 w-28 mt-1" />
                    ) : (
                        <p className="text-2xl sm:text-[26px] font-black tracking-tight text-slate-900 tabular-nums leading-none break-words">
                            {value}
                        </p>
                    )}
                </div>

                {(Icon || iconNode) && (
                    <div
                        className={cn(
                            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border",
                            "shadow-[inset_0_1px_0_0_rgba(255,255,255,0.55),0_4px_10px_-2px_rgba(15,23,42,0.18)]",
                            styles.iconBox,
                        )}
                    >
                        {iconNode ?? (Icon ? <Icon size={20} /> : null)}
                    </div>
                )}
            </div>

            {/* Bottom Section */}
            {(footer || badge) && (
                <div
                    className={cn(
                        "relative z-10 px-5 py-2.5 border-t flex items-center justify-between gap-2 text-xs font-medium",
                        styles.divider,
                        styles.footerText,
                    )}
                >
                    <span className="min-w-0 truncate tabular-nums">{footer}</span>
                    {badge && (
                        <span
                            className={cn(
                                "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0",
                                styles.badge,
                            )}
                        >
                            {badge}
                        </span>
                    )}
                </div>
            )}
        </div>
    );
}


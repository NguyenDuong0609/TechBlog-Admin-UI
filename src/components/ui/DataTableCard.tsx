"use client";

import React from "react";
import { Calendar } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Unified frosted-glass outer shell for Filter Toolbar + Data Table + Footer
 * Eliminates nested bordered boxes.
 */
export function DataTableCard({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "rounded-xl border border-white/20 bg-white/70 backdrop-blur-sm shadow-sm",
                "overflow-hidden",
                className,
            )}
        >
            {children}
        </div>
    );
}

/**
 * Integrated filter toolbar strip attached directly to the top of the table card.
 */
export function DataTableToolbar({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "bg-gray-50/50 border-b border-gray-100/80 flex flex-wrap gap-3 items-center p-4",
                className,
            )}
        >
            {children}
        </div>
    );
}

/**
 * Compact date range cluster (From - To) with calendar icon.
 */
export function DateRangeCluster({
    from,
    to,
    onFromChange,
    onToChange,
    className,
}: {
    from: string;
    to: string;
    onFromChange: (value: string) => void;
    onToChange: (value: string) => void;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 shadow-2xs",
                "focus-within:border-indigo-600 focus-within:ring-2 focus-within:ring-indigo-500/20",
                className,
            )}
        >
            <Calendar size={14} className="text-slate-400 shrink-0" />
            <input
                type="date"
                aria-label="From date"
                value={from}
                onChange={(e) => onFromChange(e.target.value)}
                className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none tabular-nums"
            />
            <span className="text-slate-400 text-xs">–</span>
            <input
                type="date"
                aria-label="To date"
                value={to}
                onChange={(e) => onToChange(e.target.value)}
                className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none tabular-nums"
            />
        </div>
    );
}

/**
 * Integrated footer strip at the bottom of the table card.
 */
export function DataTableFooter({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "bg-gray-50/30 border-t border-gray-100/80 flex items-center justify-between px-4 py-3",
                className,
            )}
        >
            {children}
        </div>
    );
}


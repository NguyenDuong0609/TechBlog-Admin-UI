import React from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "primary" | "success" | "warning" | "danger" | "info";
type BadgeSize = "sm" | "md";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
    variant?: BadgeVariant;
    size?: BadgeSize;
    dot?: boolean;
}

const variantStyles: Record<BadgeVariant, string> = {
    default: "bg-gradient-to-r from-slate-100 to-slate-200/80 text-slate-700 border border-slate-300",
    primary: "bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-800 border border-blue-300",
    success: "bg-gradient-to-r from-emerald-50 to-teal-50 text-emerald-800 border border-emerald-300",
    warning: "bg-gradient-to-r from-amber-50 to-orange-50 text-amber-900 border border-amber-300",
    danger: "bg-gradient-to-r from-rose-50 to-red-50 text-rose-800 border border-rose-300",
    info: "bg-gradient-to-r from-cyan-50 to-sky-50 text-cyan-800 border border-cyan-300",
};

const dotVariantStyles: Record<BadgeVariant, string> = {
    default: "bg-slate-500",
    primary: "bg-blue-500",
    success: "bg-green-500",
    warning: "bg-amber-500",
    danger: "bg-red-500",
    info: "bg-cyan-500",
};

const sizeStyles: Record<BadgeSize, string> = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-2.5 py-1 text-xs",
};

/**
 * Badge component for status indicators and labels
 * Supports multiple variants and optional dot indicator
 */
export function Badge({
    children,
    variant = "default",
    size = "md",
    dot = false,
    className,
    ...props
}: BadgeProps) {
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5",
                "font-medium rounded-full",
                "transition-colors duration-200",
                variantStyles[variant],
                sizeStyles[size],
                className
            )}
            {...props}
        >
            {dot && (
                <span
                    className={cn(
                        "w-1.5 h-1.5 rounded-full",
                        dotVariantStyles[variant]
                    )}
                />
            )}
            {children}
        </span>
    );
}

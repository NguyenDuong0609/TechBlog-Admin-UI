"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";
import { dismissToast, subscribeToasts, type ToastItem, type ToastType } from "@/lib/toast";
import { cn } from "@/lib/utils";

const styleMap: Record<ToastType, { container: string; icon: typeof CheckCircle2; iconColor: string }> = {
    success: {
        container: "bg-white border-emerald-200 text-slate-800",
        icon: CheckCircle2,
        iconColor: "text-emerald-600",
    },
    error: {
        container: "bg-white border-red-200 text-slate-800",
        icon: AlertCircle,
        iconColor: "text-red-600",
    },
    warning: {
        container: "bg-white border-amber-200 text-slate-800",
        icon: AlertTriangle,
        iconColor: "text-amber-600",
    },
    info: {
        container: "bg-white border-blue-200 text-slate-800",
        icon: Info,
        iconColor: "text-blue-600",
    },
};

export function Toaster() {
    const [items, setItems] = useState<ToastItem[]>([]);

    useEffect(() => {
        return subscribeToasts(setItems);
    }, []);

    if (items.length === 0) return null;

    return (
        <div
            aria-live="polite"
            className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-full max-w-sm pointer-events-none"
        >
            {items.map((item) => {
                const style = styleMap[item.type];
                const Icon = style.icon;
                return (
                    <div
                        key={item.id}
                        className={cn(
                            "pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-lg transition-all",
                            style.container
                        )}
                    >
                        <Icon size={18} className={cn("shrink-0 mt-0.5", style.iconColor)} />
                        <div className="flex-1 min-w-0">
                            {item.title && (
                                <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                            )}
                            <p className="text-sm text-slate-700 break-words">{item.message}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => dismissToast(item.id)}
                            className="shrink-0 text-slate-400 hover:text-slate-600 transition-colors"
                            aria-label="Close notification"
                        >
                            <X size={15} />
                        </button>
                    </div>
                );
            })}
        </div>
    );
}


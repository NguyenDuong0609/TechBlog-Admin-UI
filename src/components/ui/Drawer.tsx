"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { transition } from "@/motion/transitions";

interface DrawerProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    subtitle?: string;
    badge?: React.ReactNode;
    children: React.ReactNode;
    footer?: React.ReactNode;
    className?: string;
}

export function Drawer({
    isOpen,
    onClose,
    title,
    subtitle,
    badge,
    children,
    footer,
    className,
}: DrawerProps) {
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                onClose();
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [isOpen, onClose]);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex justify-end">
                    <motion.div
                        key="drawer-backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={transition}
                        onClick={onClose}
                        className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
                        aria-hidden="true"
                    />
                    <motion.aside
                        key="drawer-panel"
                        role="dialog"
                        aria-modal="true"
                        aria-label={title}
                        initial={{ x: "100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "100%" }}
                        transition={transition}
                        className={cn(
                            "relative z-10 flex h-full w-full max-w-[640px] flex-col bg-white border-l-2 border-slate-300 shadow-2xl",
                            className,
                        )}
                    >
                        <div className="flex items-start justify-between gap-4 bg-slate-50 border-b border-slate-300 px-6 py-4 shrink-0">
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2 min-w-0">
                                    <h2 className="text-base font-bold text-slate-900 min-w-0 break-words">
                                        {title}
                                    </h2>
                                    {badge}
                                </div>
                                {subtitle && (
                                    <p className="mt-0.5 text-xs text-slate-500 min-w-0 break-words">
                                        {subtitle}
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Close drawer"
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors shrink-0"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden px-6 py-5">
                            {children}
                        </div>

                        {footer && (
                            <div className="border-t border-slate-300 bg-slate-100 px-6 py-4 shrink-0">
                                {footer}
                            </div>
                        )}
                    </motion.aside>
                </div>
            )}
        </AnimatePresence>
    );
}


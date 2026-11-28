"use client";

import { useEffect, useState } from "react";
import { X, Monitor, Smartphone, Loader2, AlertCircle, Eye } from "lucide-react";
import { PostContent } from "@/components/post/PostContent";
import type { TocItem } from "@/lib/render-post";

interface PostPreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    html: string;
    toc: TocItem[];
    isLoading: boolean;
    error: string | null;
}

export function PostPreviewModal({
    isOpen,
    onClose,
    title,
    html,
    toc,
    isLoading,
    error,
}: PostPreviewModalProps) {
    const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex flex-col bg-slate-900/70 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label="Xem trước bài viết"
        >
            {/* Top bar */}
            <div className="flex items-center justify-between px-4 sm:px-6 py-3 bg-white border-b border-slate-200 shrink-0">
                <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600">
                        <Eye className="w-4 h-4" />
                    </span>
                    <div>
                        <h2 className="text-sm font-bold text-slate-900">
                            Xem trước bài viết (Client View)
                        </h2>
                        <p className="text-xs text-slate-500">
                            Render phía server bằng TipTap + Shiki · Chưa lưu vào DB
                        </p>
                    </div>
                </div>

                {/* Desktop / Mobile toggle + Close */}
                <div className="flex items-center gap-3">
                    <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                        <button
                            type="button"
                            onClick={() => setViewport("desktop")}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                viewport === "desktop"
                                    ? "bg-white text-slate-900 shadow-xs"
                                    : "text-slate-500 hover:text-slate-700"
                            }`}
                        >
                            <Monitor className="w-3.5 h-3.5" />
                            Desktop
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewport("mobile")}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                viewport === "mobile"
                                    ? "bg-white text-slate-900 shadow-xs"
                                    : "text-slate-500 hover:text-slate-700"
                            }`}
                        >
                            <Smartphone className="w-3.5 h-3.5" />
                            Mobile
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                        Đóng (Esc)
                    </button>
                </div>
            </div>

            {/* Preview body */}
            <div className="flex-1 overflow-y-auto bg-[#F9FAFB] p-4 sm:p-8">
                <div
                    className={`mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm transition-all duration-200 p-5 sm:p-8 ${
                        viewport === "mobile" ? "max-w-[420px]" : "max-w-[1200px]"
                    }`}
                >
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-500">
                            <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                            <p className="text-sm font-medium">Đang render nội dung với Shiki...</p>
                        </div>
                    ) : error ? (
                        <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                            <div>
                                <p className="font-semibold">Không thể xem trước bài viết</p>
                                <p className="mt-1">{error}</p>
                            </div>
                        </div>
                    ) : (
                        <PostContent
                            title={title || "(Chưa có tiêu đề)"}
                            html={html}
                            toc={toc}
                            isMobilePreview={viewport === "mobile"}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}


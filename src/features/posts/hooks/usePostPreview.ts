"use client";

import { useCallback, useState } from "react";
import { previewPostAction } from "@/app/admin/actions/preview-post";
import { extractTipTapPlainText, type TipTapDoc } from "@/lib/editor-extensions";
import type { TocItem } from "@/lib/render-post";
import { getAccessToken } from "@/lib/api/http";
import { authApi } from "@/lib/api/auth.api";
import { toast } from "@/lib/toast";

export function usePostPreview() {
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [html, setHtml] = useState("");
    const [toc, setToc] = useState<TocItem[]>([]);
    const [previewTitle, setPreviewTitle] = useState("");

    const openPreview = useCallback(async (title: string, content: TipTapDoc) => {
        if (isLoading) return; // Prevent double/rapid clicks while rendering

        const plainText = extractTipTapPlainText(content).trim();
        const hasNodes = Array.isArray(content?.content) && content.content.length > 0;
        if (!plainText && !hasNodes) {
            toast.warning("Chưa có nội dung để xem trước");
            return;
        }

        setPreviewTitle(title);
        setError(null);
        setIsOpen(true);
        setIsLoading(true);

        try {
            // Ensure access token is valid & refreshed if expired before calling Server Action
            await authApi.getMe();
            const accessToken = getAccessToken() || undefined;
            const res = await previewPostAction({
                title,
                contentJson: JSON.stringify(content),
                accessToken,
            });
            setHtml(res.html);
            setToc(res.toc);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Không thể render xem trước";
            setError(message);
            toast.error(message);
        } finally {
            setIsLoading(false);
        }
    }, [isLoading]);

    const closePreview = useCallback(() => {
        setIsOpen(false);
    }, []);

    return {
        isOpen,
        isLoading,
        error,
        html,
        toc,
        previewTitle,
        openPreview,
        closePreview,
    };
}


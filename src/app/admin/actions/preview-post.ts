"use server";

import { getSession, setSession } from "@/lib/session";
import { fetchProjectUser } from "@/lib/project-auth";
import { renderPost, type TocItem } from "@/lib/render-post";
import { extractTipTapPlainText, type TipTapDoc } from "@/lib/editor-extensions";

const MAX_PREVIEW_BYTES = 2 * 1024 * 1024; // 2MB
const ALLOWED_ROLES = new Set(["admin", "author", "teamleader"]);

export interface PreviewPostInput {
    title: string;
    content?: TipTapDoc;
    contentJson?: string;
}

export interface PreviewPostResult {
    html: string;
    toc: TocItem[];
}

async function verifyAdminAccess(): Promise<boolean> {
    const session = await getSession();
    if (!session) return false;

    const result = await fetchProjectUser(session);
    if (!result.user || !result.session) return false;
    if (result.session.accessToken !== session.accessToken) {
        await setSession(result.session);
    }

    const role = result.user.role;
    const roleName = String(
        typeof role === "string" ? role : role && typeof role === "object"
            ? (role as Record<string, unknown>).role ?? (role as Record<string, unknown>).name ?? ""
            : "",
    ).toLowerCase();
    return ALLOWED_ROLES.has(roleName);
}

export async function previewPostAction(
    input: PreviewPostInput
): Promise<PreviewPostResult> {
    const isAuthorized = await verifyAdminAccess();
    if (!isAuthorized) {
        throw new Error("Bạn không có quyền Admin/Author để xem trước bài viết.");
    }

    let parsedContent: TipTapDoc | undefined = input.content;
    if (typeof input.contentJson === "string") {
        try {
            parsedContent = JSON.parse(input.contentJson) as TipTapDoc;
        } catch {
            throw new Error("Nội dung bài viết không đúng định dạng JSON.");
        }
    }

    if (!parsedContent || typeof parsedContent !== "object" || parsedContent.type !== "doc") {
        throw new Error("Nội dung bài viết không hợp lệ (yêu cầu TipTap JSON type === 'doc').");
    }

    const plainText = extractTipTapPlainText(parsedContent).trim();
    if (!plainText && (!Array.isArray(parsedContent.content) || parsedContent.content.length === 0)) {
        throw new Error("Chưa có nội dung để xem trước.");
    }

    const payloadBytes = Buffer.byteLength(JSON.stringify(parsedContent), "utf8");
    if (payloadBytes > MAX_PREVIEW_BYTES) {
        throw new Error("Nội dung xem trước vượt quá giới hạn 2MB.");
    }

    return renderPost(parsedContent);
}


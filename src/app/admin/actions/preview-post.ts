"use server";

import { cookies } from "next/headers";
import { renderPost, type TocItem } from "@/lib/render-post";
import { extractTipTapPlainText, type TipTapDoc } from "@/lib/editor-extensions";

const MAX_PREVIEW_BYTES = 2 * 1024 * 1024; // 2MB
const ALLOWED_ROLES = new Set(["admin", "author", "teamleader"]);

const CANDIDATE_API_BASES = [
    process.env.API_INTERNAL_URL,
    process.env.BACKEND_API_URL,
    "http://host.docker.internal:3000",
    process.env.NEXT_PUBLIC_API_URL,
]
    .filter((v): v is string => Boolean(v))
    .map((v) => v.replace(/\/+$/, ""));

export interface PreviewPostInput {
    title: string;
    content?: TipTapDoc;
    contentJson?: string;
    accessToken?: string;
}

export interface PreviewPostResult {
    html: string;
    toc: TocItem[];
}

async function verifyAdminAccess(clientToken?: string): Promise<boolean> {
    const cookieStore = await cookies();
    const token =
        cookieStore.get("techblog_access_token")?.value ||
        cookieStore.get("access_token")?.value ||
        clientToken;

    if (!token) return false;

    const urls = Array.from(new Set(CANDIDATE_API_BASES.map((base) => `${base}/users/me`)));

    for (const url of urls) {
        try {
            const res = await fetch(url, {
                headers: { Authorization: `Bearer ${token}` },
                cache: "no-store",
            });
            if (!res.ok) {
                console.warn(`[previewPostAction] ${url} returned ${res.status}`);
                continue;
            }
            const json = await res.json();
            const user = json?.data ?? json;
            const roleName = String(
                typeof user?.role === "string"
                    ? user.role
                    : user?.role?.role || user?.role?.name || ""
            ).toLowerCase();
            if (ALLOWED_ROLES.has(roleName)) {
                return true;
            }
            console.warn(`[previewPostAction] Role "${roleName}" not in ALLOWED_ROLES`);
            return false;
        } catch {
            // Try fallback URL
        }
    }
    return false;
}

export async function previewPostAction(
    input: PreviewPostInput
): Promise<PreviewPostResult> {
    const isAuthorized = await verifyAdminAccess(input.accessToken);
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


import StarterKit from "@tiptap/starter-kit";
import Heading from "@tiptap/extension-heading";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { mergeAttributes } from "@tiptap/core";
import { createLowlight, common } from "lowlight";

export interface TipTapNode {
    type: string;
    attrs?: Record<string, unknown>;
    content?: TipTapNode[];
    marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
    text?: string;
}

export interface TipTapDoc {
    type: "doc";
    content: TipTapNode[];
    [key: string]: unknown;
}

export const EMPTY_TIPTAP_DOC: TipTapDoc = {
    type: "doc",
    content: [],
};

export function headingToId(text: string): string {
    return (text || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/[^\w\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-");
}

export function extractTipTapPlainText(doc: TipTapDoc | TipTapNode | null | undefined): string {
    if (!doc) return "";
    if ("text" in doc && typeof doc.text === "string") return doc.text;
    if (Array.isArray(doc.content)) {
        return doc.content.map((child) => extractTipTapPlainText(child)).filter(Boolean).join(" ");
    }
    return "";
}

export function normalizeTipTapContent(raw: unknown): TipTapDoc {
    if (!raw) return EMPTY_TIPTAP_DOC;
    if (typeof raw === "object" && !Array.isArray(raw)) {
        const obj = raw as Record<string, unknown>;
        if (obj.type === "doc") {
            return {
                type: "doc",
                content: Array.isArray(obj.content) ? (obj.content as TipTapNode[]) : [],
            };
        }
    }
    if (typeof raw === "string") {
        const trimmed = raw.trim();
        if (!trimmed) return EMPTY_TIPTAP_DOC;
        try {
            const parsed = JSON.parse(trimmed);
            if (parsed && typeof parsed === "object" && parsed.type === "doc") {
                return parsed as TipTapDoc;
            }
        } catch {
            // Plain text fallback for legacy posts
        }
        return {
            type: "doc",
            content: [
                {
                    type: "paragraph",
                    content: [{ type: "text", text: trimmed }],
                },
            ],
        };
    }
    return EMPTY_TIPTAP_DOC;
}

const HeadingWithId = Heading.extend({
    renderHTML({ node, HTMLAttributes }) {
        const hasLevel = this.options.levels.includes(node.attrs.level);
        const level = hasLevel ? node.attrs.level : this.options.levels[0];
        const attrs = mergeAttributes(this.options.HTMLAttributes, HTMLAttributes);
        if (level === 2 || level === 3) {
            const id = headingToId(node.textContent || "");
            if (id) attrs.id = id;
        }
        return [`h${level}`, attrs, 0];
    },
});

const lowlight = createLowlight(common);

export function createEditorExtensions(placeholderText = "Bắt đầu viết nội dung bài viết...") {
    return [
        StarterKit.configure({
            codeBlock: false,
            heading: false,
        }),
        HeadingWithId.configure({
            levels: [1, 2, 3],
        }),
        CodeBlockLowlight.configure({
            lowlight,
            defaultLanguage: "plaintext",
        }),
        Link.configure({
            openOnClick: false,
            HTMLAttributes: {
                class: "text-indigo-600 underline hover:text-indigo-800",
            },
        }),
        Image.configure({
            HTMLAttributes: {
                class: "rounded-lg max-w-full h-auto",
            },
        }),
        Placeholder.configure({
            placeholder: placeholderText,
        }),
    ];
}

export const editorExtensions = createEditorExtensions();


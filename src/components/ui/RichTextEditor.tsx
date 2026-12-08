"use client";

import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import { cn } from "@/lib/utils";
import {
    createEditorExtensions,
    EMPTY_TIPTAP_DOC,
    normalizeTipTapContent,
    type TipTapDoc,
} from "@/lib/editor-extensions";
import {
    Bold,
    Italic,
    Strikethrough,
    Heading2,
    Heading3,
    List,
    ListOrdered,
    Quote,
    Undo,
    Redo,
    Link as LinkIcon,
    Image as ImageIcon,
    Code,
    Code2,
    Minus,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

interface RichTextEditorProps {
    content: TipTapDoc | Record<string, unknown> | string;
    onChange?: (content: TipTapDoc) => void;
    onHtmlChange?: (html: string) => void;
    outputFormat?: "json" | "html";
    className?: string;
    placeholder?: string;
}

const ToolbarButton = ({
    onClick,
    isActive = false,
    disabled = false,
    icon: Icon,
    title,
}: {
    onClick: () => void;
    isActive?: boolean;
    disabled?: boolean;
    icon: React.ComponentType<{ size?: number }>;
    title: string;
}) => (
    <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        title={title}
        className={cn(
            "p-1.5 rounded-md transition-colors duration-200 disabled:opacity-40",
            isActive
                ? "bg-indigo-100 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-800"
        )}
    >
        <Icon size={16} />
    </button>
);

const CODE_LANGUAGES = [
    { value: "yaml", label: "YAML" },
    { value: "bash", label: "Bash" },
    { value: "typescript", label: "TypeScript" },
    { value: "javascript", label: "JavaScript" },
    { value: "json", label: "JSON" },
    { value: "sql", label: "SQL" },
    { value: "python", label: "Python" },
    { value: "go", label: "Go" },
    { value: "rust", label: "Rust" },
    { value: "html", label: "HTML" },
    { value: "css", label: "CSS" },
    { value: "plaintext", label: "Plaintext" },
];

const EditorToolbar = ({ editor }: { editor: Editor | null }) => {
    if (!editor) return null;

    const currentLang = editor.isActive("codeBlock")
        ? (editor.getAttributes("codeBlock").language as string) || "plaintext"
        : "yaml";

    return (
        <div className="flex items-center flex-wrap gap-1 px-3 py-2 border-b border-slate-200 bg-slate-50 rounded-t-lg">
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                isActive={editor.isActive("heading", { level: 2 })}
                icon={Heading2}
                title="Heading 2 (Mục lục)"
            />
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                isActive={editor.isActive("heading", { level: 3 })}
                icon={Heading3}
                title="Heading 3"
            />
            <div className="w-px h-5 bg-slate-300 mx-1" />
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleBold().run()}
                isActive={editor.isActive("bold")}
                icon={Bold}
                title="Bold"
            />
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleItalic().run()}
                isActive={editor.isActive("italic")}
                icon={Italic}
                title="Italic"
            />
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleStrike().run()}
                isActive={editor.isActive("strike")}
                icon={Strikethrough}
                title="Strikethrough"
            />
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleCode().run()}
                isActive={editor.isActive("code")}
                icon={Code}
                title="Inline Code"
            />
            <div className="w-px h-5 bg-slate-300 mx-1" />
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                isActive={editor.isActive("bulletList")}
                icon={List}
                title="Bullet List"
            />
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                isActive={editor.isActive("orderedList")}
                icon={ListOrdered}
                title="Ordered List"
            />
            <ToolbarButton
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
                isActive={editor.isActive("blockquote")}
                icon={Quote}
                title="Blockquote"
            />
            <ToolbarButton
                onClick={() => editor.chain().focus().setHorizontalRule().run()}
                icon={Minus}
                title="Horizontal Rule"
            />
            <div className="w-px h-5 bg-slate-300 mx-1" />
            <div className="flex items-center gap-1">
                <ToolbarButton
                    onClick={() =>
                        editor.chain().focus().toggleCodeBlock({ language: currentLang }).run()
                    }
                    isActive={editor.isActive("codeBlock")}
                    icon={Code2}
                    title="Code Block"
                />
                <select
                    className="text-xs border border-slate-200 rounded px-1.5 py-1 bg-white text-slate-700 cursor-pointer hover:border-indigo-400 focus:outline-none"
                    value={currentLang}
                    onChange={(e) => {
                        const language = e.target.value;
                        if (editor.isActive("codeBlock")) {
                            editor.chain().focus().updateAttributes("codeBlock", { language }).run();
                        } else {
                            editor.chain().focus().toggleCodeBlock({ language }).run();
                        }
                    }}
                    title="Code language"
                >
                    {CODE_LANGUAGES.map((l) => (
                        <option key={l.value} value={l.value}>
                            {l.label}
                        </option>
                    ))}
                </select>
            </div>
            <div className="w-px h-5 bg-slate-300 mx-1" />
            <ToolbarButton
                onClick={() => {
                    const previousUrl = editor.getAttributes("link").href;
                    const url = window.prompt("URL", previousUrl);
                    if (url === null) return;
                    if (url === "") {
                        editor.chain().focus().extendMarkRange("link").unsetLink().run();
                        return;
                    }
                    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
                }}
                isActive={editor.isActive("link")}
                icon={LinkIcon}
                title="Link"
            />
            <ToolbarButton
                onClick={() => {
                    const url = window.prompt("Image URL");
                    if (url) {
                        editor.chain().focus().setImage({ src: url }).run();
                    }
                }}
                isActive={editor.isActive("image")}
                icon={ImageIcon}
                title="Image"
            />
            <div className="w-px h-5 bg-slate-300 mx-1 ml-auto" />
            <ToolbarButton
                onClick={() => editor.chain().focus().undo().run()}
                disabled={!editor.can().undo()}
                icon={Undo}
                title="Undo"
            />
            <ToolbarButton
                onClick={() => editor.chain().focus().redo().run()}
                disabled={!editor.can().redo()}
                icon={Redo}
                title="Redo"
            />
        </div>
    );
};

export function RichTextEditor({
    content,
    onChange,
    onHtmlChange,
    outputFormat = "json",
    className,
    placeholder,
}: RichTextEditorProps) {
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    const normalizedContent = useMemo(
        () => (outputFormat === "html" && typeof content === "string" ? content : normalizeTipTapContent(content)),
        [content, outputFormat],
    );
    const extensions = useMemo(() => createEditorExtensions(placeholder), [placeholder]);

    const editor = useEditor({
        extensions,
        content: normalizedContent,
        immediatelyRender: false,
        editorProps: {
            attributes: {
                class: cn(
                    "prose prose-sm prose-slate max-w-none focus:outline-none min-h-[360px] px-4 py-3 [&_pre]:bg-[#0F172A] [&_pre]:text-slate-100 [&_pre]:rounded-lg [&_pre]:p-4 [&_pre]:font-mono [&_pre]:text-sm [&_code]:font-mono",
                    className
                ),
            },
        },
        onUpdate: ({ editor: ed }) => {
            onChange?.((ed.getJSON() as TipTapDoc) || EMPTY_TIPTAP_DOC);
            onHtmlChange?.(ed.getHTML());
        },
    });

    // Sync content when loaded externally (e.g. EditPostPage fetching from API)
    useEffect(() => {
        if (!editor || editor.isFocused) return;
        if (outputFormat === "html" && typeof normalizedContent === "string") {
            if (normalizedContent !== editor.getHTML()) {
                editor.commands.setContent(normalizedContent, { emitUpdate: false });
            }
            return;
        }
        const incomingStr = JSON.stringify(normalizedContent);
        const currentStr = JSON.stringify(editor.getJSON());
        if (incomingStr !== currentStr) {
            editor.commands.setContent(normalizedContent, { emitUpdate: false });
        }
    }, [normalizedContent, editor, outputFormat]);

    if (!isMounted || !editor) {
        return (
            <div className="min-h-[360px] border border-slate-200 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 animate-pulse">
                Loading editor...
            </div>
        );
    }

    return (
        <div className="border border-slate-200 rounded-lg overflow-hidden bg-white focus-within:ring-2 focus-within:ring-indigo-500/10 focus-within:border-indigo-500 transition-all duration-200 shadow-sm hover:border-slate-300">
            <EditorToolbar editor={editor} />
            <EditorContent editor={editor} />
            <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-400 flex items-center justify-between">
                <span>
                    {outputFormat === "html"
                        ? "Rich Text Editor (HTML)"
                        : "TipTap JSON (jsonb) · H2 tự động tạo mục lục trên trang đọc bài"}
                </span>
                <span>Code block hỗ trợ YAML, Bash, TS, JS, JSON, SQL...</span>
            </div>
        </div>
    );
}

export { RichTextEditor as PostEditor };

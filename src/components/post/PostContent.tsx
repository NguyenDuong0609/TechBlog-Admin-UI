"use client";

import { useEffect, useRef, useState } from "react";
import type { TocItem } from "@/lib/render-post";

interface PostContentProps {
    title?: string;
    html: string;
    toc?: TocItem[];
    isMobilePreview?: boolean;
}

export function PostContent({
    title,
    html,
    toc = [],
    isMobilePreview = false,
}: PostContentProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [activeId, setActiveId] = useState<string>(toc[0]?.id || "");

    // Copy handler for Shiki code blocks inside preview
    useEffect(() => {
        const root = containerRef.current;
        if (!root) return;

        const handleClick = async (event: MouseEvent) => {
            const target = event.target as HTMLElement | null;
            const btn = target?.closest<HTMLButtonElement>("[data-copy-code='true']");
            if (!btn) return;

            const block = btn.closest("[data-code-block='true']");
            const codeText = block?.querySelector("code")?.textContent || "";
            if (!codeText) return;

            try {
                await navigator.clipboard.writeText(codeText);
                const label = btn.querySelector("span");
                if (label) {
                    const prev = label.textContent || "Copy";
                    label.textContent = "Đã copy";
                    setTimeout(() => {
                        label.textContent = prev;
                    }, 2000);
                }
            } catch {
                // Ignore clipboard errors
            }
        };

        root.addEventListener("click", handleClick);
        return () => root.removeEventListener("click", handleClick);
    }, [html]);

    const currentActiveId = toc.some((t) => t.id === activeId) ? activeId : (toc[0]?.id || "");

    const scrollToHeading = (id: string) => {
        const root = containerRef.current;
        if (!root) return;
        const target = root.querySelector<HTMLElement>(`[id="${CSS.escape(id)}"]`);
        if (target) {
            target.scrollIntoView({ behavior: "smooth", block: "start" });
            setActiveId(id);
        }
    };

    return (
        <div ref={containerRef} className="w-full">
            {title && (
                <div className="pb-6 mb-8 border-b border-slate-200">
                    <h1 className="font-extrabold text-2xl sm:text-3xl text-slate-900 leading-[1.3] tracking-tight">
                        {title}
                    </h1>
                </div>
            )}

            <div className={isMobilePreview ? "flex flex-col gap-6" : "flex flex-col lg:flex-row gap-8 items-start"}>
                <article
                    id="article-content"
                    className="post-content flex-1 w-full min-w-0 prose prose-slate max-w-none
                        prose-headings:font-bold prose-headings:tracking-tight prose-headings:text-slate-900
                        prose-h2:text-[22px] prose-h2:mt-10 prose-h2:mb-4 prose-h2:pb-2 prose-h2:border-b prose-h2:border-slate-200
                        prose-h3:text-[18px] prose-h3:mt-8 prose-h3:mb-3
                        prose-p:text-[15px] sm:prose-p:text-[16px] prose-p:leading-[1.85] prose-p:text-slate-700
                        prose-a:text-blue-600 prose-a:font-semibold hover:prose-a:underline
                        prose-strong:text-slate-900 prose-strong:font-bold
                        prose-pre:my-0 prose-pre:p-0 prose-pre:bg-transparent prose-pre:border-0 prose-pre:rounded-none prose-pre:shadow-none
                        prose-img:rounded-xl prose-img:border prose-img:border-slate-200"
                    dangerouslySetInnerHTML={{ __html: html }}
                />

                {toc.length > 0 && (
                    <aside
                        className={
                            isMobilePreview
                                ? "w-full border border-slate-200 rounded-xl bg-slate-50 p-4 order-first"
                                : "w-full lg:w-[280px] shrink-0 lg:sticky lg:top-4 border border-slate-200 rounded-xl bg-white p-4 shadow-xs"
                        }
                    >
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                            Mục lục bài viết
                        </div>
                        <ul className="space-y-1.5">
                            {toc.map((item) => {
                                const isActive = currentActiveId === item.id;
                                return (
                                    <li key={item.id} className={item.level === 3 ? "pl-3" : ""}>
                                        <button
                                            type="button"
                                            onClick={() => scrollToHeading(item.id)}
                                            className={`w-full text-left text-[13px] leading-snug py-1.5 px-2.5 rounded-md transition-colors cursor-pointer ${
                                                isActive
                                                    ? "bg-blue-50 text-blue-700 font-semibold"
                                                    : "text-slate-600 hover:text-blue-600 hover:bg-slate-50"
                                            }`}
                                        >
                                            {item.text}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </aside>
                )}
            </div>
        </div>
    );
}


"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardBody, Badge, Input, Select, Button } from "@/components/ui";
import { cn, formatNumber } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { containerVariants, fadeInUp } from "@/motion/variants";
import { transition } from "@/motion/transitions";
import {
    Award,
    FileText,
    Clock,
    Code2,
    Link2,
    Star,
    Info,
    ChevronDown,
    ChevronUp,
    Search,
    Edit,
} from "lucide-react";
import { usePostList } from "@/modules/techblog/posts/hooks/usePosts";
import type { Post } from "@/types/api";
import { extractTipTapPlainText, normalizeTipTapContent } from "@/lib/editor-extensions";

// ─── Helper: Simulate content quality metrics ────────────────────────────────

function countTipTapNodes(node: { type?: string; content?: unknown[]; marks?: Array<{ type?: string }> }): { codeBlocks: number; links: number } {
    let codeBlocks = node.type === "codeBlock" ? 1 : 0;
    let links = Array.isArray(node.marks) ? node.marks.filter((m) => m.type === "link").length : 0;
    if (Array.isArray(node.content)) {
        for (const child of node.content) {
            if (child && typeof child === "object") {
                const sub = countTipTapNodes(child as { type?: string; content?: unknown[]; marks?: Array<{ type?: string }> });
                codeBlocks += sub.codeBlocks;
                links += sub.links;
            }
        }
    }
    return { codeBlocks, links };
}

function getContentMetrics(post: Post) {
    const doc = normalizeTipTapContent(post.content);
    const plainText = extractTipTapPlainText(doc);
    const wordCount = plainText.split(/\s+/).filter(Boolean).length;
    const readingTime = post.readingTime || Math.max(1, Math.round(wordCount / 200));
    const { codeBlocks, links: internalLinks } =
        typeof post.content === "string"
            ? {
                  codeBlocks: (post.content.match(/```/g) || []).length / 2,
                  links: (post.content.match(/\[.*?\]\(.*?\)/g) || []).length,
              }
            : countTipTapNodes(doc);
    // Content score based on metrics
    const score = Math.min(
        100,
        Math.round(
            (wordCount >= 500 ? 25 : (wordCount / 500) * 25) +
            (codeBlocks >= 2 ? 25 : codeBlocks * 12.5) +
            (internalLinks >= 2 ? 20 : internalLinks * 10) +
            (readingTime >= 3 ? 15 : (readingTime / 3) * 15) +
            (post.status === "PUBLISHED" ? 15 : 5)
        )
    );

    return {
        wordCount,
        readingTime,
        codeBlocks: Math.floor(codeBlocks),
        internalLinks,
        score,
    };
}

// ─── Tooltip Component ───────────────────────────────────────────────────────

function InfoTooltip({ text }: { text: string }) {
    const [show, setShow] = useState(false);

    return (
        <span
            className="relative inline-flex"
            onMouseEnter={() => setShow(true)}
            onMouseLeave={() => setShow(false)}
        >
            <Info size={14} className="text-slate-400 cursor-help" />
            {show && (
                <span className={cn(
                    "absolute bottom-full left-1/2 -translate-x-1/2 mb-2",
                    "px-3 py-2 text-xs text-white bg-slate-800 rounded-lg",
                    "shadow-lg whitespace-nowrap z-50",
                    "animate-in fade-in-0 zoom-in-95 duration-150"
                )}>
                    {text}
                    <span className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-slate-800" />
                </span>
            )}
        </span>
    );
}

// ─── Metric Item ─────────────────────────────────────────────────────────────

function MetricItem({
    icon: Icon,
    label,
    value,
    tooltip,
    color = "text-slate-600",
}: {
    icon: React.ElementType;
    label: string;
    value: string | number;
    tooltip: string;
    color?: string;
}) {
    return (
        <div className="flex items-center gap-2">
            <Icon size={16} className={color} />
            <span className="text-sm text-slate-500">{label}</span>
            <span className="text-sm font-semibold text-slate-700">{value}</span>
            <InfoTooltip text={tooltip} />
        </div>
    );
}

// ─── Score Bar ───────────────────────────────────────────────────────────────

function ScoreBar({ score }: { score: number }) {
    const color =
        score >= 80
            ? "bg-emerald-500"
            : score >= 50
                ? "bg-amber-500"
                : "bg-red-400";

    const textColor =
        score >= 80
            ? "text-emerald-700"
            : score >= 50
                ? "text-amber-700"
                : "text-red-600";

    return (
        <div className="flex items-center gap-3">
            <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                    className={cn("h-full rounded-full transition-all duration-500", color)}
                    style={{ width: `${score}%` }}
                />
            </div>
            <span className={cn("text-sm font-bold min-w-[36px] text-right", textColor)}>
                {score}
            </span>
        </div>
    );
}

// ─── Summary Stat ────────────────────────────────────────────────────────────

function SummaryStat({
    title,
    value,
    icon: Icon,
    tone,
}: {
    title: string;
    value: string | number;
    icon: React.ElementType;
    tone: "indigo" | "emerald" | "amber";
}) {
    const toneStyles = {
        indigo: "bg-[#3525CD]/10 text-[#3525CD]",
        emerald: "bg-emerald-50 text-emerald-600",
        amber: "bg-amber-50 text-amber-600",
    };

    return (
        <motion.div variants={fadeInUp}>
            <Card className="border-slate-200/80 shadow-2xs">
                <CardBody className="flex items-center justify-between">
                    <div className="space-y-1">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{title}</p>
                        <p className="text-2xl font-black text-slate-900 tabular-nums">
                            {typeof value === "number" ? formatNumber(value) : value}
                        </p>
                    </div>
                    <div className={cn("p-2.5 rounded-xl", toneStyles[tone])}>
                        <Icon className="w-5 h-5" />
                    </div>
                </CardBody>
            </Card>
        </motion.div>
    );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function ContentQualityPage() {
    const { data: postsData, isLoading } = usePostList();
    const posts = useMemo(() => (postsData as Post[]) || [], [postsData]);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [scoreFilter, setScoreFilter] = useState<"all" | "needs-work" | "good" | "excellent">("all");
    const [sortOrder, setSortOrder] = useState<"default" | "score-desc" | "score-asc">("score-desc");

    // Compute metrics for all posts
    const postsWithMetrics = useMemo(
        () =>
            posts.map((post) => ({
                ...post,
                metrics: getContentMetrics(post),
            })),
        [posts],
    );

    const filteredPosts = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const filtered = postsWithMetrics.filter((p) => {
            if (q && !p.title.toLowerCase().includes(q)) return false;
            const s = p.metrics.score;
            if (scoreFilter === "needs-work" && s >= 50) return false;
            if (scoreFilter === "good" && (s < 50 || s >= 80)) return false;
            if (scoreFilter === "excellent" && s < 80) return false;
            return true;
        });

        if (sortOrder === "score-desc") {
            return [...filtered].sort((a, b) => b.metrics.score - a.metrics.score);
        }
        if (sortOrder === "score-asc") {
            return [...filtered].sort((a, b) => a.metrics.score - b.metrics.score);
        }
        return filtered;
    }, [postsWithMetrics, searchQuery, scoreFilter, sortOrder]);

    // Summary stats
    const avgScore =
        postsWithMetrics.length > 0
            ? Math.round(
                postsWithMetrics.reduce((s, p) => s + p.metrics.score, 0) / postsWithMetrics.length
            )
            : 0;
    const totalWords = postsWithMetrics.reduce((s, p) => s + p.metrics.wordCount, 0);
    const avgReadTime =
        postsWithMetrics.length > 0
            ? Math.round(
                postsWithMetrics.reduce((s, p) => s + p.metrics.readingTime, 0) / postsWithMetrics.length
            )
            : 0;

    if (isLoading) {
        return (
            <div className="flex bg-white h-96 items-center justify-center rounded-xl shadow-sm border border-slate-100">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                    <p className="text-sm text-slate-500 font-medium">Loading content metrics...</p>
                </div>
            </div>
        );
    }

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Content Quality"
                description="Evaluate the quality and readability of your technical articles"
                icon={Award}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Content Quality" },
                ]}
            />

            {/* Summary Cards */}
            <motion.div
                variants={containerVariants}
                initial="initial"
                animate="animate"
                className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-6"
            >
                <SummaryStat title="Average Score" value={avgScore} icon={Star} tone="indigo" />
                <SummaryStat title="Total Words" value={totalWords} icon={FileText} tone="emerald" />
                <SummaryStat title="Avg Reading Time" value={`${avgReadTime} min`} icon={Clock} tone="amber" />
            </motion.div>

            <Card>
                <CardBody className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex-1 max-w-md">
                        <Input
                            placeholder="Search articles..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            leftIcon={Search}
                            fullWidth
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-50 p-1">
                            {([
                                { key: "all", label: "All" },
                                { key: "needs-work", label: "Needs Work (<50)" },
                                { key: "good", label: "Good (50-79)" },
                                { key: "excellent", label: "Excellent (80+)" },
                            ] as const).map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setScoreFilter(tab.key)}
                                    className={cn(
                                        "px-3 py-1.5 text-xs font-semibold rounded-lg transition-all",
                                        scoreFilter === tab.key
                                            ? "bg-white text-[#3525CD] shadow-2xs"
                                            : "text-slate-600 hover:text-slate-900",
                                    )}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                        <div className="w-44">
                            <Select
                                options={[
                                    { value: "score-desc", label: "Score: High to Low" },
                                    { value: "score-asc", label: "Score: Low to High" },
                                    { value: "default", label: "Default Order" },
                                ]}
                                value={sortOrder}
                                onChange={(val) => setSortOrder(val as typeof sortOrder)}
                                fullWidth
                            />
                        </div>
                    </div>
                </CardBody>
            </Card>

            {/* Post Quality Cards */}
            {filteredPosts.length === 0 ? (
                <Card>
                    <div className="flex flex-col items-center justify-center py-16">
                        <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mb-4">
                            <FileText className="w-7 h-7 text-slate-400" />
                        </div>
                        <p className="text-slate-700 font-medium mb-1">
                            {postsWithMetrics.length === 0 ? "No posts yet" : "No matching articles"}
                        </p>
                        <p className="text-sm text-slate-500">
                            {postsWithMetrics.length === 0
                                ? "Create your first post to see content quality metrics here."
                                : "Try adjusting your search or score filter."}
                        </p>
                    </div>
                </Card>
            ) : (
                <div className="space-y-3">
                    {filteredPosts.map((post) => {
                        const isExpanded = expandedId === post.id;
                        const m = post.metrics;

                        return (
                            <Card key={post.id} className="transition-all duration-200">
                                <div
                                    className="flex items-center justify-between cursor-pointer"
                                    onClick={() => setExpandedId(isExpanded ? null : post.id)}
                                >
                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                        <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                                            <FileText size={18} className="text-slate-400" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="font-medium text-slate-800 truncate">
                                                {post.title}
                                            </p>
                                            <div className="flex items-center gap-3 mt-1">
                                                <Badge
                                                    variant={post.status === "PUBLISHED" ? "success" : "warning"}
                                                    size="sm"
                                                    dot
                                                >
                                                    {post.status}
                                                </Badge>
                                                <span className="text-xs text-slate-400 tabular-nums">
                                                    {m.wordCount} words · {m.readingTime} min read
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-4 flex-shrink-0">
                                        <div className="hidden sm:block w-32">
                                            <ScoreBar score={m.score} />
                                        </div>
                                        {isExpanded ? (
                                            <ChevronUp size={18} className="text-slate-400" />
                                        ) : (
                                            <ChevronDown size={18} className="text-slate-400" />
                                        )}
                                    </div>
                                </div>

                                <AnimatePresence initial={false}>
                                    {isExpanded && (
                                        <motion.div
                                            key={`${post.id}-details`}
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={transition}
                                            className="overflow-hidden"
                                        >
                                            <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                                                    <MetricItem
                                                        icon={FileText}
                                                        label="Words"
                                                        value={formatNumber(m.wordCount)}
                                                        tooltip="Total number of words in the article. Aim for 500+ for thorough coverage."
                                                        color="text-blue-500"
                                                    />
                                                    <MetricItem
                                                        icon={Clock}
                                                        label="Read Time"
                                                        value={`${m.readingTime} min`}
                                                        tooltip="Estimated reading time based on 200 words per minute average."
                                                        color="text-amber-500"
                                                    />
                                                    <MetricItem
                                                        icon={Code2}
                                                        label="Code Blocks"
                                                        value={m.codeBlocks}
                                                        tooltip="Number of code blocks. Technical articles benefit from 2+ code examples."
                                                        color="text-emerald-500"
                                                    />
                                                    <MetricItem
                                                        icon={Link2}
                                                        label="Links"
                                                        value={m.internalLinks}
                                                        tooltip="Number of internal/external links. Links improve SEO and reader navigation."
                                                        color="text-purple-500"
                                                    />
                                                    <MetricItem
                                                        icon={Star}
                                                        label="Score"
                                                        value={`${m.score}/100`}
                                                        tooltip="Content quality score based on word count, code blocks, links, and reading time."
                                                        color="text-sky-500"
                                                    />
                                                </div>
                                                {/* Expanded Score Bar on mobile */}
                                                <div className="sm:hidden">
                                                    <p className="text-xs text-slate-500 mb-1">Content Score</p>
                                                    <ScoreBar score={m.score} />
                                                </div>
                                                <div className="flex justify-end">
                                                    <Link href={`/admin/posts/${post.id}/edit`}>
                                                        <Button size="sm" variant="outline" icon={Edit}>
                                                            Edit & Improve
                                                        </Button>
                                                    </Link>
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </Card>
                        );
                    })}
                </div>
            )}
        </PageWrapper>
    );
}

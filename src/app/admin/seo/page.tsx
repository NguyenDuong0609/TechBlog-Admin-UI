"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardBody, Badge, Table, type TableColumn, Input, Button } from "@/components/ui";
import { Search, Globe, Loader2, CheckCircle2, AlertTriangle, FileText, Gauge } from "lucide-react";
import { motion } from "framer-motion";
import { containerVariants, fadeInUp } from "@/motion/variants";
import { cn } from "@/lib/utils";
import { usePostList } from "@/modules/techblog/posts/hooks/usePosts";
import type { Post } from "@/types/api";

interface SEOPost {
    id: string;
    title: string;
    slug: string;
    metaTitleStatus: "good" | "missing" | "long";
    metaDescStatus: "good" | "missing" | "long";
    score: number;
}

function evaluateSeo(post: Post): SEOPost {
    const titleLen = (post.metaTitle || "").trim().length;
    const descLen = (post.metaDescription || "").trim().length;

    const metaTitleStatus: SEOPost["metaTitleStatus"] =
        titleLen === 0 ? "missing" : titleLen > 60 ? "long" : "good";
    const metaDescStatus: SEOPost["metaDescStatus"] =
        descLen === 0 ? "missing" : descLen > 160 ? "long" : "good";

    let score = 20;
    if (metaTitleStatus === "good") score += 40;
    else if (metaTitleStatus === "long") score += 20;
    if (metaDescStatus === "good") score += 40;
    else if (metaDescStatus === "long") score += 20;

    return {
        id: post.id,
        title: post.title,
        slug: `/${post.slug}`,
        metaTitleStatus,
        metaDescStatus,
        score,
    };
}

const columns: TableColumn<SEOPost>[] = [
    {
        key: "title",
        header: "Post Title",
        render: (val, row) => (
            <div className="space-y-1">
                <p className="font-semibold text-slate-800">{val as string}</p>
                <p className="text-[10px] text-slate-400 font-mono">{row.slug}</p>
            </div>
        ),
    },
    {
        key: "metaTitleStatus",
        header: "Meta Title",
        render: (val) => {
            if (val === "good") return <Badge variant="success" dot>Optimal</Badge>;
            if (val === "long") return <Badge variant="warning" dot>Too Long (&gt;60)</Badge>;
            return <Badge variant="danger" dot>Missing</Badge>;
        },
    },
    {
        key: "metaDescStatus",
        header: "Meta Description",
        render: (val) => {
            if (val === "good") return <Badge variant="success" dot>Optimal</Badge>;
            if (val === "long") return <Badge variant="warning" dot>Too Long (&gt;160)</Badge>;
            return <Badge variant="danger" dot>Missing</Badge>;
        },
    },
    {
        key: "score",
        header: "SEO Score",
        align: "right",
        render: (val) => {
            const score = val as number;
            return (
                <span
                    className={cn(
                        "font-bold px-2 py-0.5 rounded text-xs tabular-nums",
                        score >= 80
                            ? "bg-emerald-50 text-emerald-700"
                            : score >= 50
                              ? "bg-amber-50 text-amber-700"
                              : "bg-red-50 text-red-700"
                    )}
                >
                    {score}%
                </span>
            );
        },
    },
    {
        key: "actions",
        header: "",
        align: "right",
        render: (_, row) => (
            <Link href={`/admin/posts/${row.id}/edit`}>
                <Button variant="ghost" size="sm">
                    Optimize
                </Button>
            </Link>
        ),
    },
];

export default function SeoPage() {
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<"all" | "missing" | "long" | "optimal">("all");
    const { data: posts = [], isLoading } = usePostList({ limit: 100 });

    const seoPosts = useMemo(() => posts.map(evaluateSeo), [posts]);

    const kpis = useMemo(() => {
        const total = seoPosts.length;
        const optimal = seoPosts.filter((p) => p.score >= 80).length;
        const missing = seoPosts.filter(
            (p) => p.metaTitleStatus === "missing" || p.metaDescStatus === "missing",
        ).length;
        const avg = total > 0 ? Math.round(seoPosts.reduce((s, p) => s + p.score, 0) / total) : 0;
        return { total, optimal, missing, avg };
    }, [seoPosts]);

    const filtered = useMemo(
        () =>
            seoPosts.filter((p) => {
                const matchesSearch =
                    p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    p.slug.toLowerCase().includes(searchQuery.toLowerCase());
                if (!matchesSearch) return false;
                if (statusFilter === "missing") {
                    return p.metaTitleStatus === "missing" || p.metaDescStatus === "missing";
                }
                if (statusFilter === "long") {
                    return p.metaTitleStatus === "long" || p.metaDescStatus === "long";
                }
                if (statusFilter === "optimal") {
                    return p.score >= 80;
                }
                return true;
            }),
        [seoPosts, searchQuery, statusFilter]
    );

    if (isLoading) {
        return (
            <div className="flex bg-white h-96 items-center justify-center rounded-xl shadow-sm border border-slate-100">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            </div>
        );
    }

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="SEO Audit"
                description="Audit meta titles and descriptions across all posts"
                icon={Globe}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "SEO Audit" },
                ]}
            />

            <motion.div
                variants={containerVariants}
                initial="initial"
                animate="animate"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
            >
                {[
                    { label: "Total Audited", value: kpis.total, icon: FileText, tone: "bg-[#3525CD]/10 text-[#3525CD]" },
                    { label: "Optimal (>=80%)", value: kpis.optimal, icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-600" },
                    { label: "Missing Meta", value: kpis.missing, icon: AlertTriangle, tone: "bg-red-50 text-red-600" },
                    { label: "Avg Score", value: `${kpis.avg}%`, icon: Gauge, tone: "bg-amber-50 text-amber-600" },
                ].map((kpi) => (
                    <motion.div key={kpi.label} variants={fadeInUp}>
                        <Card className="border-slate-200/80 shadow-2xs">
                            <CardBody className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                        {kpi.label}
                                    </p>
                                    <p className="text-2xl font-black text-slate-900 mt-1 tabular-nums">
                                        {kpi.value}
                                    </p>
                                </div>
                                <div className={cn("p-2.5 rounded-xl", kpi.tone)}>
                                    <kpi.icon size={20} />
                                </div>
                            </CardBody>
                        </Card>
                    </motion.div>
                ))}
            </motion.div>

            <Card>
                <CardBody className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex-1 max-w-md">
                        <Input
                            placeholder="Search posts..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            leftIcon={Search}
                            fullWidth
                        />
                    </div>
                    <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-50 p-1 self-start sm:self-auto">
                        {([
                            { key: "all", label: "All" },
                            { key: "missing", label: "Missing Meta" },
                            { key: "long", label: "Too Long" },
                            { key: "optimal", label: "Optimal" },
                        ] as const).map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setStatusFilter(tab.key)}
                                className={cn(
                                    "px-3 py-1.5 text-xs font-semibold rounded-lg transition-all",
                                    statusFilter === tab.key
                                        ? "bg-white text-[#3525CD] shadow-2xs"
                                        : "text-slate-600 hover:text-slate-900",
                                )}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </CardBody>
            </Card>

            <Card noPadding>
                <Table
                    columns={columns}
                    data={filtered}
                    keyExtractor={(row) => row.id}
                    emptyMessage="No posts to audit"
                />
            </Card>
        </PageWrapper>
    );
}

"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/common";
import { Card, CardBody, Badge, Table, type TableColumn, Input, Button } from "@/components/ui";
import { Search, Globe, Loader2 } from "lucide-react";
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
                        "font-bold px-2 py-0.5 rounded text-xs",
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
    const { data: posts = [], isLoading } = usePostList({ limit: 100 });

    const seoPosts = useMemo(() => posts.map(evaluateSeo), [posts]);
    const filtered = useMemo(
        () =>
            seoPosts.filter(
                (p) =>
                    p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    p.slug.toLowerCase().includes(searchQuery.toLowerCase())
            ),
        [seoPosts, searchQuery]
    );

    if (isLoading) {
        return (
            <div className="flex bg-white h-96 items-center justify-center rounded-xl shadow-sm border border-slate-100">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <PageHeader
                title="SEO Audit"
                description="Audit meta titles and descriptions across all posts"
                icon={Globe}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "SEO Audit" },
                ]}
            />

            <Card>
                <CardBody>
                    <div className="max-w-md">
                        <Input
                            placeholder="Search posts..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            leftIcon={Search}
                            fullWidth
                        />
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
        </div>
    );
}

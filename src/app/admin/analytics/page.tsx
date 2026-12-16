"use client";

import { projectQueryKey } from "@/lib/query-keys";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader, CardBody, Badge, GlassStatCard, type GlassStatTone, Skeleton } from "@/components/ui";
import { cn, formatNumber } from "@/lib/utils";
import { BarChart3, Eye, MessageSquare, Heart, FileText, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import { containerVariants, fadeInUp } from "@/motion/variants";
import { transition } from "@/motion/transitions";
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
} from "recharts";
import { dashboardApi } from "@/lib/api/dashboard.api";
import { usePostList } from "@/modules/techblog/posts/hooks/usePosts";

export default function AnalyticsPage() {
    const [sortBy, setSortBy] = useState<"views" | "comments" | "reactions">("views");

    const { data: stats, isLoading: statsLoading } = useQuery({
        queryKey: projectQueryKey(["dashboard", "stats"]),
        queryFn: async () => (await dashboardApi.getStats()).data,
    });

    const { data: posts = [], isLoading: postsLoading } = usePostList({ limit: 100 });

    const chartData = useMemo(() => {
        return [...posts]
            .sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))
            .slice(0, 10)
            .map((p) => ({
                name: p.title.length > 20 ? `${p.title.slice(0, 20)}...` : p.title,
                views: p.viewCount || 0,
                reactions: p.reactionCount || 0,
                comments: p.commentCount || 0,
            }));
    }, [posts]);

    const sortedPosts = useMemo(() => {
        return [...posts].sort((a, b) => {
            if (sortBy === "comments") return (b.commentCount || 0) - (a.commentCount || 0);
            if (sortBy === "reactions") return (b.reactionCount || 0) - (a.reactionCount || 0);
            return (b.viewCount || 0) - (a.viewCount || 0);
        });
    }, [posts, sortBy]);

    if (statsLoading || postsLoading) {
        return (
            <PageWrapper className="space-y-6">
                <PageHeader
                    title="Analytics"
                    description="Real-time engagement and view metrics from your posts"
                    icon={BarChart3}
                    breadcrumbs={[
                        { label: "Admin", href: "/admin/dashboard" },
                        { label: "Analytics" },
                    ]}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <Card key={i}>
                            <CardBody className="space-y-3">
                                <Skeleton className="h-3 w-24" />
                                <Skeleton className="h-8 w-20" />
                            </CardBody>
                        </Card>
                    ))}
                </div>
                <Card>
                    <CardBody>
                        <Skeleton className="h-80 w-full rounded-xl" />
                    </CardBody>
                </Card>
            </PageWrapper>
        );
    }

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Analytics"
                description="Real-time engagement and view metrics from your posts"
                icon={BarChart3}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Analytics" },
                ]}
            />

            <motion.div
                variants={containerVariants}
                initial="initial"
                animate="animate"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
            >
                {[
                    {
                        label: "Total Posts",
                        value: stats?.totalPosts ?? posts.length,
                        icon: FileText,
                        tone: "indigo" as GlassStatTone,
                        footer: "Published & draft",
                    },
                    {
                        label: "Total Views",
                        value: stats?.totalViews ?? 0,
                        icon: Eye,
                        tone: "sky" as GlassStatTone,
                        footer: "Reader impressions",
                    },
                    {
                        label: "Total Comments",
                        value: stats?.totalComments ?? 0,
                        icon: MessageSquare,
                        tone: "amber" as GlassStatTone,
                        footer: "Community replies",
                    },
                    {
                        label: "Total Reactions",
                        value: stats?.totalReactions ?? 0,
                        icon: Heart,
                        tone: "rose" as GlassStatTone,
                        footer: "Likes & bookmarks",
                    },
                ].map((item) => (
                    <motion.div key={item.label} variants={fadeInUp}>
                        <GlassStatCard
                            label={item.label}
                            value={formatNumber(item.value)}
                            icon={item.icon}
                            tone={item.tone}
                            footer={item.footer}
                        />
                    </motion.div>
                ))}
            </motion.div>

            <Card>
                <CardHeader title="Top 10 Posts Performance" subtitle="Views, reactions, and comments" />
                <CardBody>
                    {chartData.length === 0 ? (
                        <div className="flex h-64 flex-col items-center justify-center text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50">
                            <BarChart3 size={28} className="text-slate-300 mb-2" />
                            <p className="text-sm font-semibold text-slate-700">No analytics data yet</p>
                            <p className="text-xs text-slate-400 mt-1">
                                Publish posts to start tracking views, reactions, and comments.
                            </p>
                        </div>
                    ) : (
                        <div className="h-80 w-full tabular-nums">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
                                    <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                                    <Tooltip />
                                    <Legend />
                                    <Bar dataKey="views" name="Views" fill="#3525CD" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="reactions" name="Reactions" fill="#10b981" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="comments" name="Comments" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </CardBody>
            </Card>

            <Card>
                <CardHeader
                    title="Post Leaderboard"
                    action={
                        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
                            {(["views", "reactions", "comments"] as const).map((key) => (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => setSortBy(key)}
                                    className={cn(
                                        "relative px-3 py-1 rounded-lg text-xs font-bold capitalize transition-colors",
                                        sortBy === key ? "text-white" : "text-slate-600 hover:text-slate-900",
                                    )}
                                >
                                    {sortBy === key && (
                                        <motion.span
                                            layoutId="analytics-sort-tab"
                                            className="absolute inset-0 rounded-lg bg-[#3525CD]"
                                            transition={transition}
                                        />
                                    )}
                                    <span className="relative z-10">{key}</span>
                                </button>
                            ))}
                        </div>
                    }
                />
                <CardBody className="divide-y divide-slate-100">
                    {sortedPosts.length === 0 ? (
                        <p className="py-8 text-center text-sm text-slate-400">No posts available.</p>
                    ) : (
                        sortedPosts.slice(0, 15).map((post, idx) => (
                            <Link
                                key={post.id}
                                href={`/admin/posts/${post.id}/edit`}
                                className="py-3 px-2 -mx-2 rounded-lg flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors group"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <span className="text-xs font-bold text-slate-400 w-6 tabular-nums">#{idx + 1}</span>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-slate-800 group-hover:text-[#3525CD] transition-colors truncate flex items-center gap-1">
                                            <span className="truncate">{post.title}</span>
                                            <ArrowUpRight size={13} className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                                        </p>
                                        <p className="text-xs text-slate-400 font-mono truncate">/{post.slug}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 shrink-0 tabular-nums">
                                    <Badge variant={post.status === "PUBLISHED" ? "success" : "warning"} size="sm">
                                        {post.status}
                                    </Badge>
                                    <span className="hidden sm:inline">{formatNumber(post.viewCount || 0)} views</span>
                                    <span className="hidden md:inline">{formatNumber(post.reactionCount || 0)} reactions</span>
                                    <span className="hidden md:inline">{formatNumber(post.commentCount || 0)} comments</span>
                                </div>
                            </Link>
                        ))
                    )}
                </CardBody>
            </Card>
        </PageWrapper>
    );
}

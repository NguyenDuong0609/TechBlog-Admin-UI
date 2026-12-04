"use client";


import { projectQueryKey } from "@/lib/query-keys";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader, CardBody, Badge } from "@/components/ui";
import { cn, formatNumber } from "@/lib/utils";
import { BarChart3, Eye, MessageSquare, Heart, FileText, Loader2 } from "lucide-react";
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
            <div className="flex bg-white h-96 items-center justify-center rounded-xl shadow-sm border border-slate-100">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            </div>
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { label: "Total Posts", value: stats?.totalPosts ?? posts.length, icon: FileText },
                    { label: "Total Views", value: stats?.totalViews ?? 0, icon: Eye },
                    { label: "Total Comments", value: stats?.totalComments ?? 0, icon: MessageSquare },
                    { label: "Total Reactions", value: stats?.totalReactions ?? 0, icon: Heart },
                ].map((item) => (
                    <Card key={item.label}>
                        <CardBody className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                    {item.label}
                                </p>
                                <p className="text-2xl font-black text-slate-900 mt-1">
                                    {formatNumber(item.value)}
                                </p>
                            </div>
                            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
                                <item.icon size={20} />
                            </div>
                        </CardBody>
                    </Card>
                ))}
            </div>

            <Card>
                <CardHeader title="Top 10 Posts Performance" subtitle="Views, reactions, and comments" />
                <CardBody>
                    <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                                <YAxis tick={{ fontSize: 11 }} />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="views" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="reactions" fill="#10b981" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="comments" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </CardBody>
            </Card>

            <Card>
                <CardHeader
                    title="Post Leaderboard"
                    action={
                        <div className="flex gap-2">
                            {(["views", "reactions", "comments"] as const).map((key) => (
                                <button
                                    key={key}
                                    onClick={() => setSortBy(key)}
                                    className={cn(
                                        "px-3 py-1 rounded-lg text-xs font-semibold capitalize",
                                        sortBy === key
                                            ? "bg-slate-900 text-white"
                                            : "bg-slate-100 text-slate-600"
                                    )}
                                >
                                    {key}
                                </button>
                            ))}
                        </div>
                    }
                />
                <CardBody className="divide-y divide-slate-100">
                    {sortedPosts.slice(0, 15).map((post, idx) => (
                        <div key={post.id} className="py-3 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3 min-w-0">
                                <span className="text-xs font-bold text-slate-400 w-6">#{idx + 1}</span>
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold text-slate-800 truncate">{post.title}</p>
                                    <p className="text-xs text-slate-400">/{post.slug}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 shrink-0">
                                <Badge variant={post.status === "PUBLISHED" ? "success" : "warning"} size="sm">
                                    {post.status}
                                </Badge>
                                <span>{formatNumber(post.viewCount || 0)} views</span>
                                <span>{formatNumber(post.reactionCount || 0)} reactions</span>
                                <span>{formatNumber(post.commentCount || 0)} comments</span>
                            </div>
                        </div>
                    ))}
                </CardBody>
            </Card>
        </PageWrapper>
    );
}

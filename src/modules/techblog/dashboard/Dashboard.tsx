"use client";


import { projectQueryKey } from "@/lib/query-keys";
import { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/common";
import { Card, CardHeader, CardBody, Badge, Avatar, Button, Table, type TableColumn } from "@/components/ui";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { cn, formatDate, formatNumber } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { AnimatePresence, motion } from "framer-motion";
import { fadeInUp } from "@/motion/variants";
import {
    LayoutDashboard,
    FileText,
    Users,
    Eye,
    MessageSquare,
    Heart,
    ArrowUpRight,
    Loader2,
    AlertTriangle,
    ExternalLink,
    Clock,
    Plus,
    FolderOpen,
    CheckCircle2,
    Archive,
} from "lucide-react";
import { useApprovePost, useArchivePost, usePostList } from "@/modules/techblog/posts/hooks/usePosts";
import { useUserList } from "@/modules/techblog/users/hooks/useUsers";
import { dashboardApi } from "@/lib/api/dashboard.api";
import { getUserFullName, getUserRoleName, type Post, type User } from "@/types/api";
import type { ChartDataPoint } from "./components/TrafficChart";

const TrafficChart = dynamic(() => import("./components/TrafficChart"), { ssr: false });

function StatCard({
    title,
    value,
    suffix = "",
    isHighlight = false,
    tooltip,
    icon: Icon,
}: {
    title: string;
    value: string | number;
    suffix?: string;
    isHighlight?: boolean;
    tooltip?: string;
    icon?: React.ElementType;
}) {
    return (
        <Card
            className={cn(
                "transition-all duration-200 border-slate-200/60 shadow-none hover:border-slate-300 group relative",
                isHighlight && "bg-indigo-50/50 border-indigo-200/60 ring-1 ring-indigo-500/5 shadow-sm"
            )}
        >
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-slate-400/80">
                        {title}
                    </p>
                    {Icon && (
                        <div
                            className={cn(
                                "p-2 rounded-lg transition-colors duration-200",
                                isHighlight ? "bg-indigo-100/50 text-indigo-600" : "bg-slate-100 text-slate-400"
                            )}
                        >
                            <Icon size={16} />
                        </div>
                    )}
                </div>
                <div className="flex items-end justify-between">
                    <p
                        className={cn(
                            "text-3xl font-black tracking-tight text-slate-900 tabular-nums leading-none",
                            isHighlight && "text-indigo-700"
                        )}
                    >
                        {typeof value === "number" ? formatNumber(value) : value}
                        {suffix && <span className="text-xl ml-0.5">{suffix}</span>}
                    </p>
                </div>
            </div>

            {tooltip && (
                <div className="absolute top-0 right-0 p-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    <div className="bg-slate-800 text-white text-[10px] px-2 py-1 rounded shadow-lg whitespace-nowrap -translate-y-full mt-[-4px]">
                        {tooltip}
                    </div>
                </div>
            )}
        </Card>
    );
}

function ActionCard({
    title,
    count,
    actionLabel,
    href,
    variant = "warning",
}: {
    title: string;
    count: number;
    actionLabel: string;
    href: string;
    variant?: "warning" | "danger" | "info";
}) {
    const styles = {
        warning: "bg-amber-50/50 border-amber-200/60 text-amber-900",
        danger: "bg-red-50/50 border-red-200/60 text-red-900",
        info: "bg-blue-50/50 border-blue-200/60 text-blue-900",
    };

    return (
        <div
            className={cn(
                "flex items-center justify-between p-4 rounded-xl border transition-all duration-200 hover:shadow-sm",
                styles[variant]
            )}
        >
            <div className="flex items-center gap-4">
                <div
                    className={cn(
                        "p-2.5 rounded-lg",
                        variant === "warning"
                            ? "bg-amber-100 text-amber-600"
                            : variant === "danger"
                              ? "bg-red-100 text-red-600"
                              : "bg-blue-100 text-blue-600"
                    )}
                >
                    <AlertTriangle size={20} />
                </div>
                <div>
                    <h4 className="text-sm font-bold">{title}</h4>
                    <p className="text-xs opacity-70 font-medium">{count} items</p>
                </div>
            </div>
            <Link
                href={count > 0 ? href : "#"}
                className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider bg-white rounded-lg border border-inherit shadow-sm hover:translate-x-0.5 transition-transform",
                    count === 0 && "opacity-50 cursor-not-allowed grayscale"
                )}
            >
                {count > 0 ? actionLabel : "All Clear"}
                <ExternalLink size={12} />
            </Link>
        </div>
    );
}

const statusVariantMap: Record<string, "success" | "warning" | "info" | "default"> = {
    PUBLISHED: "success",
    PENDING: "info",
    DRAFT: "warning",
    ARCHIVED: "default",
};

const recentPostsColumns: TableColumn<Post>[] = [
    {
        key: "title",
        header: "Title",
        render: (_, post) => (
            <Link href={`/admin/posts/${post.id}/edit`} className="min-w-0 py-1 group block max-w-[200px] lg:max-w-[300px]">
                <p className="font-semibold text-slate-800 transition-colors group-hover:text-indigo-600 truncate">
                    {post.title}
                </p>
                {post.category?.name && (
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                        {post.category.name}
                    </span>
                )}
            </Link>
        ),
    },
    {
        key: "status",
        header: "Status",
        render: (_, post) => (
            <Badge variant={statusVariantMap[post.status] || "default"} dot size="sm">
                {post.status}
            </Badge>
        ),
    },
    {
        key: "viewCount",
        header: "Views",
        align: "right" as const,
        render: (value) => (
            <span className="tabular-nums font-medium text-slate-600">
                {formatNumber((value as number) || 0)}
            </span>
        ),
    },
    {
        key: "commentCount",
        header: "Comments",
        align: "right" as const,
        render: (value) => (
            <span className="tabular-nums font-medium text-slate-600">
                {formatNumber((value as number) || 0)}
            </span>
        ),
    },
    {
        key: "created_at",
        header: "Created",
        align: "right" as const,
        render: (value) => (
            <span className="text-slate-400 tabular-nums text-xs whitespace-nowrap">
                {value ? formatDate(value as string) : "—"}
            </span>
        ),
    },
];

const recentUsersColumns: TableColumn<User>[] = [
    {
        key: "first_name",
        header: "User",
        render: (_, user) => {
            const fullName = getUserFullName(user);
            return (
                <div className="flex items-center gap-3">
                    <Avatar name={fullName} src={user.avatar} size="sm" />
                    <div className="min-w-0">
                        <p className="font-medium text-slate-800 truncate max-w-[140px]">{fullName}</p>
                        <p className="text-xs text-slate-500 truncate max-w-[140px]">{user.email}</p>
                    </div>
                </div>
            );
        },
    },
    {
        key: "role",
        header: "Role",
        align: "right" as const,
        render: (_, user) => (
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {getUserRoleName(user.role)}
            </span>
        ),
    },
];

export default function TechBlogDashboard() {
    const [timeRange, setTimeRange] = useState<"7d" | "30d" | "90d">("30d");
    const [selectedPostIds, setSelectedPostIds] = useState<Array<string | number>>([]);
    const [bulkActionLoading, setBulkActionLoading] = useState<"approve" | "archive" | null>(null);

    const approvePostMutation = useApprovePost();
    const archivePostMutation = useArchivePost();

    const handleBulkPostAction = async (action: "approve" | "archive") => {
        if (selectedPostIds.length === 0) return;
        setBulkActionLoading(action);
        try {
            const mutation = action === "approve" ? approvePostMutation : archivePostMutation;
            await Promise.all(selectedPostIds.map((id) => mutation.mutateAsync(String(id))));
            toast.success(
                action === "approve"
                    ? `Approved ${selectedPostIds.length} post(s)`
                    : `Archived ${selectedPostIds.length} post(s)`
            );
            setSelectedPostIds([]);
        } catch {
            // hook handles toast error
        } finally {
            setBulkActionLoading(null);
        }
    };

    const { data: stats, isLoading: isStatsLoading } = useQuery({
        queryKey: projectQueryKey(["dashboard", "stats"]),
        queryFn: async () => (await dashboardApi.getStats()).data,
    });

    const { data: topPosts = [] } = useQuery({
        queryKey: projectQueryKey(["dashboard", "top-posts"]),
        queryFn: async () => (await dashboardApi.getTopPosts(5)).data || [],
    });

    const { data: posts = [], isLoading: isPostsLoading } = usePostList({ limit: 100 });
    const { data: users = [] } = useUserList({ limit: 10 });

    const chartData = useMemo<ChartDataPoint[]>(() => {
        const days = timeRange === "7d" ? 7 : timeRange === "30d" ? 30 : 90;
        const now = new Date();
        const buckets = new Map<string, { views: number; reads: number }>();

        for (let i = days - 1; i >= 0; i--) {
            const d = new Date(now);
            d.setDate(d.getDate() - i);
            const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
            buckets.set(label, { views: 0, reads: 0 });
        }

        posts.forEach((post) => {
            const d = new Date(post.publishedAt || post.created_at);
            const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
            const bucket = buckets.get(label);
            if (bucket) {
                bucket.views += post.viewCount || 0;
                bucket.reads += post.reactionCount || 0;
            }
        });

        return Array.from(buckets.entries()).map(([name, val]) => ({
            name,
            views: val.views,
            reads: val.reads,
        }));
    }, [posts, timeRange]);

    const missingSeoCount = useMemo(
        () => posts.filter((p) => !p.metaTitle || !p.metaDescription).length,
        [posts]
    );
    const pendingPosts = useMemo(
        () => posts.filter((p) => p.status === "PENDING"),
        [posts]
    );
    const draftPosts = useMemo(
        () => posts.filter((p) => p.status === "DRAFT"),
        [posts]
    );

    const statsCards = [
        {
            title: "Total Posts",
            value: stats?.totalPosts ?? posts.length,
            tooltip: `${stats?.publishedPosts ?? 0} published`,
            icon: FileText,
        },
        {
            title: "Total Views",
            value: stats?.totalViews ?? 0,
            isHighlight: true,
            tooltip: "Aggregated post views",
            icon: Eye,
        },
        {
            title: "Total Comments",
            value: stats?.totalComments ?? 0,
            tooltip: "Comments across all posts",
            icon: MessageSquare,
        },
        {
            title: "Total Reactions",
            value: stats?.totalReactions ?? 0,
            isHighlight: true,
            tooltip: "Likes & reactions",
            icon: Heart,
        },
        {
            title: stats?.totalUsers !== undefined ? "Total Users" : "Draft Posts",
            value: stats?.totalUsers !== undefined ? stats.totalUsers : (stats?.draftPosts ?? draftPosts.length),
            tooltip: stats?.totalCategories !== undefined ? `${stats.totalCategories} categories, ${stats.totalTags ?? 0} tags` : undefined,
            icon: stats?.totalUsers !== undefined ? Users : FolderOpen,
        },
    ];

    if (isStatsLoading || isPostsLoading) {
        return (
            <div className="flex bg-white h-96 items-center justify-center rounded-xl shadow-sm border border-slate-100">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                    <p className="text-sm text-slate-500 font-medium">Loading dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <PageWrapper className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <PageHeader
                    title="Dashboard"
                    description="Live overview of your blog platform."
                    icon={LayoutDashboard}
                />
                <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-slate-200/60 shadow-sm mb-6">
                    {(["7d", "30d", "90d"] as const).map((range) => (
                        <button
                            key={range}
                            onClick={() => setTimeRange(range)}
                            className={cn(
                                "px-4 py-1.5 text-[11px] font-black uppercase tracking-wider rounded-lg transition-all",
                                timeRange === range
                                    ? "bg-slate-900 text-white shadow-md shadow-slate-200"
                                    : "text-slate-400 hover:text-slate-600 hover:bg-slate-50"
                            )}
                        >
                            {range}
                        </button>
                    ))}
                </div>
            </div>

            <div className="mb-6 flex items-center justify-end">
                <Link
                    href="/admin/posts/create"
                    className={cn(
                        "inline-flex items-center justify-center gap-2",
                        "px-4 py-2 text-sm font-bold text-white rounded-lg",
                        "bg-gradient-to-r from-indigo-600 to-indigo-700",
                        "shadow-md shadow-indigo-500/20 hover:shadow-lg hover:shadow-indigo-500/30",
                        "transition-all duration-200"
                    )}
                >
                    <Plus size={16} />
                    Create New Post
                </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {statsCards.map((stat) => (
                    <StatCard key={stat.title} {...stat} />
                ))}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <div className="xl:col-span-8 flex flex-col gap-6 w-full min-w-0">
                    <Card className="overflow-hidden shadow-none border-slate-200/60 w-full">
                        <CardHeader
                            title="Views & Reactions by Post Date"
                            subtitle={`Activity (${timeRange})`}
                        />
                        <CardBody>
                            <TrafficChart data={chartData} />
                        </CardBody>
                    </Card>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <Card noPadding className="w-full">
                            <div className="p-6 pb-0">
                                <CardHeader
                                    title="Recent Posts"
                                    subtitle="Latest entries"
                                    action={
                                        <Link
                                            href="/admin/posts"
                                            className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 font-medium"
                                        >
                                            View All
                                            <ArrowUpRight size={14} />
                                        </Link>
                                    }
                                />
                            </div>
                            <AnimatePresence>
                                {selectedPostIds.length > 0 && (
                                    <motion.div
                                        variants={fadeInUp}
                                        initial="initial"
                                        animate="animate"
                                        exit="exit"
                                        className="mx-6 mt-3 mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2"
                                    >
                                        <span className="text-xs font-bold text-indigo-900 tabular-nums">
                                            {selectedPostIds.length} selected
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                icon={CheckCircle2}
                                                isLoading={bulkActionLoading === "approve"}
                                                disabled={bulkActionLoading !== null}
                                                onClick={() => handleBulkPostAction("approve")}
                                                className="h-7 px-2.5 text-xs bg-white"
                                            >
                                                Approve
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                icon={Archive}
                                                isLoading={bulkActionLoading === "archive"}
                                                disabled={bulkActionLoading !== null}
                                                onClick={() => handleBulkPostAction("archive")}
                                                className="h-7 px-2.5 text-xs bg-white"
                                            >
                                                Archive
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => setSelectedPostIds([])}
                                                className="h-7 px-2 text-xs text-slate-500"
                                            >
                                                Clear
                                            </Button>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                            <div className="overflow-x-auto">
                                <Table
                                    columns={recentPostsColumns}
                                    data={posts.slice(0, 5)}
                                    keyExtractor={(post) => post.id}
                                    selectable
                                    selectedKeys={selectedPostIds}
                                    onSelectionChange={setSelectedPostIds}
                                    compact
                                    emptyMessage="No posts found"
                                />
                            </div>
                        </Card>

                        <Card noPadding className="w-full">
                            <div className="p-6 pb-0">
                                <CardHeader
                                    title="Recent Users"
                                    subtitle="Registered accounts"
                                    action={
                                        <Link
                                            href="/admin/users"
                                            className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 font-medium"
                                        >
                                            View All
                                            <ArrowUpRight size={14} />
                                        </Link>
                                    }
                                />
                            </div>
                            <div className="overflow-x-auto">
                                <Table
                                    columns={recentUsersColumns}
                                    data={users.slice(0, 5)}
                                    keyExtractor={(user) => user.id}
                                    compact
                                    emptyMessage="No users found"
                                />
                            </div>
                        </Card>
                    </div>
                </div>

                <div className="xl:col-span-4 flex flex-col gap-6 w-full min-w-0">
                    <div className="flex flex-col gap-3">
                        <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 pl-1">
                            Action Queue
                        </h3>
                        <ActionCard
                            title="Pending Review"
                            count={pendingPosts.length}
                            actionLabel="Review"
                            href="/admin/posts?status=PENDING"
                            variant="warning"
                        />
                        <ActionCard
                            title="Missing SEO Meta"
                            count={missingSeoCount}
                            actionLabel="Optimize"
                            href="/admin/seo"
                            variant="danger"
                        />
                        <ActionCard
                            title="Draft Posts"
                            count={draftPosts.length}
                            actionLabel="Continue"
                            href="/admin/posts?status=DRAFT"
                            variant="info"
                        />
                    </div>

                    <Card className="shadow-none border-slate-200/60 overflow-hidden">
                        <CardHeader title="Top Viewed Posts" subtitle="Most popular published posts" />
                        <CardBody className="pt-2">
                            <div className="space-y-4">
                                {topPosts.length === 0 && (
                                    <p className="text-xs text-slate-400 py-4 text-center">No published posts yet.</p>
                                )}
                                {topPosts.map((post, i) => (
                                    <Link
                                        key={post.id}
                                        href={`/admin/posts/${post.id}/edit`}
                                        className="flex items-center justify-between group"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-400">
                                                0{i + 1}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-bold text-slate-800 truncate group-hover:text-indigo-600 transition-colors">
                                                    {post.title}
                                                </p>
                                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight truncate">
                                                    {formatNumber(post.viewCount || 0)} views • {post.readingTime || 1} min read
                                                </p>
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </CardBody>
                    </Card>

                    <Card className="shadow-none border-slate-200/60 bg-slate-50/30">
                        <CardHeader title="Drafts & Pending" subtitle="In progress" icon={Clock} />
                        <CardBody className="space-y-3 pt-1">
                            {[...pendingPosts, ...draftPosts].slice(0, 3).map((post) => (
                                <Link
                                    key={post.id}
                                    href={`/admin/posts/${post.id}/edit`}
                                    className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-200 shadow-sm hover:border-indigo-300 transition-colors"
                                >
                                    <div className="min-w-0 pr-2">
                                        <p className="text-xs font-bold text-slate-800 truncate">{post.title}</p>
                                        <p className="text-[10px] text-slate-500 mt-0.5">
                                            {formatDate(post.updated_at || post.created_at)}
                                        </p>
                                    </div>
                                    <Badge variant={statusVariantMap[post.status] || "default"} size="sm">
                                        {post.status}
                                    </Badge>
                                </Link>
                            ))}
                            {pendingPosts.length === 0 && draftPosts.length === 0 && (
                                <p className="text-xs text-slate-400 text-center py-3">No drafts or pending posts.</p>
                            )}
                        </CardBody>
                    </Card>
                </div>
            </div>
        </PageWrapper>
    );
}

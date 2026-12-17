"use client";

import { useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import {
    Button,
    DataTableCard,
    DataTableFooter,
    DataTableToolbar,
    Input,
    Badge,
    Table,
    Pagination,
    Select,
    Modal,
    Dropdown,
    type TableColumn,
} from "@/components/ui";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { AnimatePresence, motion } from "framer-motion";
import { fadeInUp } from "@/motion/variants";
import { formatDate, formatNumber, cn } from "@/lib/utils";
import {
    FileText,
    Plus,
    Search,
    Edit,
    Trash2,
    Loader2,
    Globe,
    Archive,
    Send,
    CheckCircle2,
    XCircle,
    Eye,
    Clock,
    AlertTriangle,
    Calendar,
    CalendarX,
    RotateCcw,
    Heart,
    Link2,
    FileCode2,
    MoreHorizontal,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { projectQueryKey } from "@/lib/query-keys";
import { postsApi } from "@/modules/techblog/posts/api";
import { toast } from "@/lib/toast";
import {
    usePostList,
    usePaginatedPostList,
    useDeletePost,
    useRestorePost,
    useSubmitPost,
    usePublishPost,
    useArchivePost,
    useApprovePost,
    useRejectPost,
    usePendingPostCount,
    useSchedulePost,
    useCancelSchedulePost,
    usePostReactions,
    useToggleReaction,
} from "@/modules/techblog/posts/hooks/usePosts";
import { useReviewMode } from "@/providers/ReviewModeProvider";
import { useAuthStore } from "@/store/auth.store";
import { getUserRoleName, type Post, type PostStatus } from "@/types/api";

const statusOptions = [
    { value: "all", label: "All Status" },
    { value: "PUBLISHED", label: "Published" },
    { value: "PENDING", label: "Pending Review" },
    { value: "SCHEDULED", label: "Scheduled" },
    { value: "DRAFT", label: "Draft" },
    { value: "ARCHIVED", label: "Archived" },
];

const statusBadgeMap: Record<string, "success" | "warning" | "info" | "default"> = {
    PUBLISHED: "success",
    PENDING: "info",
    SCHEDULED: "info",
    DRAFT: "warning",
    ARCHIVED: "default",
};

export default function PostsPage() {
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [quickFilter, setQuickFilter] = useState<"all" | "seo-issues" | "high-perf">("all");
    const [currentPage, setCurrentPage] = useState(1);
    const { isReviewMode } = useReviewMode();
    const user = useAuthStore((s) => s.user);
    const isAdmin = getUserRoleName(user?.role) === "Admin";
    const itemsPerPage = 10;

    const { data: posts = [], isLoading: isListLoading, error: listError } = usePostList({ limit: 100 });
    const { data: paginatedPage, isLoading: isPageLoading, error: pageError } = usePaginatedPostList(
        {
            limit: itemsPerPage,
            offset: (currentPage - 1) * itemsPerPage,
            status: statusFilter !== "all" ? (statusFilter as PostStatus) : undefined,
            search: searchQuery.trim() || undefined,
        },
        quickFilter === "all"
    );
    const isLoading = quickFilter === "all" ? isPageLoading : isListLoading;
    const error = quickFilter === "all" ? pageError : listError;

    const deletePostMutation = useDeletePost();
    const submitPostMutation = useSubmitPost();
    const publishPostMutation = usePublishPost();
    const archivePostMutation = useArchivePost();
    const approvePostMutation = useApprovePost();
    const rejectPostMutation = useRejectPost();
    const schedulePostMutation = useSchedulePost();
    const cancelScheduleMutation = useCancelSchedulePost();
    const restorePostMutation = useRestorePost();
    const toggleReactionMutation = useToggleReaction();

    const [previewPostId, setPreviewPostId] = useState<string | null>(null);
    const [tokenInput, setTokenInput] = useState("");
    const [isTokenModalOpen, setIsTokenModalOpen] = useState(false);
    const [tokenPreviewPost, setTokenPreviewPost] = useState<Post | null>(null);
    const [isLoadingToken, setIsLoadingToken] = useState(false);
    const [sitemapXml, setSitemapXml] = useState<string | null>(null);
    const [isLoadingSitemap, setIsLoadingSitemap] = useState(false);

    const { data: previewPost, isLoading: isPreviewLoading } = useQuery({
        queryKey: projectQueryKey(["posts", previewPostId, "preview"]),
        queryFn: async () => (await postsApi.getPreview(previewPostId!)).data,
        enabled: !!previewPostId,
    });
    const { data: reactions } = usePostReactions(previewPostId || "", !!previewPostId);
    const { data: relatedPosts = [] } = useQuery({
        queryKey: projectQueryKey(["posts", previewPost?.slug, "related"]),
        queryFn: async () => (await postsApi.getRelated(previewPost!.slug, 4)).data || [],
        enabled: !!previewPost?.slug,
    });

    const handleLoadTokenPreview = async () => {
        if (!tokenInput.trim()) return;
        setIsLoadingToken(true);
        try {
            const res = await postsApi.getPreviewByToken(tokenInput.trim());
            setTokenPreviewPost(res.data);
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Invalid or expired preview token");
            setTokenPreviewPost(null);
        } finally {
            setIsLoadingToken(false);
        }
    };

    const handleOpenSitemap = async () => {
        setIsLoadingSitemap(true);
        try {
            const res = await postsApi.getSitemap();
            setSitemapXml(typeof res.data === "string" ? res.data : JSON.stringify(res.data, null, 2));
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to load sitemap");
        } finally {
            setIsLoadingSitemap(false);
        }
    };
    const { data: pendingCountData } = usePendingPostCount(isAdmin);

    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [deletingPost, setDeletingPost] = useState<Post | null>(null);
    const [rejectingPost, setRejectingPost] = useState<Post | null>(null);
    const [rejectReason, setRejectReason] = useState("");
    const [schedulingPost, setSchedulingPost] = useState<Post | null>(null);
    const [scheduledAtInput, setScheduledAtInput] = useState("");
    const [selectedPostIds, setSelectedPostIds] = useState<Array<string | number>>([]);
    const [bulkActionLoading, setBulkActionLoading] = useState<"submit" | "publish" | "delete" | null>(null);

    const handleBulkAction = async (action: "submit" | "publish" | "delete") => {
        if (selectedPostIds.length === 0) return;
        setBulkActionLoading(action);
        try {
            const ids = selectedPostIds.map(String);
            if (action === "submit") {
                await Promise.all(ids.map((id) => submitPostMutation.mutateAsync(id)));
                toast.success(`Submitted ${ids.length} post(s) for review`);
            } else if (action === "publish") {
                await Promise.all(ids.map((id) => publishPostMutation.mutateAsync(id)));
                toast.success(`Published ${ids.length} post(s)`);
            } else {
                await Promise.all(ids.map((id) => deletePostMutation.mutateAsync(id)));
                toast.success(`Deleted ${ids.length} post(s)`);
            }
            setSelectedPostIds([]);
        } catch {
            // hook handles toast error
        } finally {
            setBulkActionLoading(null);
        }
    };

    const handleOpenDelete = (post: Post) => {
        setDeletingPost(post);
        setIsDeleteOpen(true);
    };

    const handleDelete = async () => {
        if (!deletingPost) return;
        try {
            await deletePostMutation.mutateAsync(deletingPost.id);
            setIsDeleteOpen(false);
            setDeletingPost(null);
        } catch (err) {
            console.error("Failed to delete post", err);
        }
    };

    const handleReject = async () => {
        if (!rejectingPost || rejectReason.trim().length < 5) return;
        try {
            await rejectPostMutation.mutateAsync({
                id: rejectingPost.id,
                reason: rejectReason.trim(),
            });
            setRejectingPost(null);
            setRejectReason("");
        } catch (err) {
            console.error("Failed to reject post", err);
        }
    };

    const handleSchedule = async () => {
        if (!schedulingPost || !scheduledAtInput) return;
        try {
            await schedulePostMutation.mutateAsync({
                id: schedulingPost.id,
                scheduledAt: new Date(scheduledAtInput).toISOString(),
            });
            setSchedulingPost(null);
            setScheduledAtInput("");
        } catch (err) {
            console.error("Failed to schedule post", err);
        }
    };

    const filteredPosts = posts.filter((post) => {
        const matchesSearch =
            post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (post.excerpt || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
            post.slug.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = statusFilter === "all" || post.status === statusFilter;

        let matchesQuick = true;
        if (quickFilter === "seo-issues") {
            matchesQuick = !post.metaTitle || !post.metaDescription;
        } else if (quickFilter === "high-perf") {
            matchesQuick = (post.viewCount || 0) >= 100;
        }

        return matchesSearch && matchesStatus && matchesQuick;
    });

    const totalPages =
        quickFilter === "all"
            ? Math.max(1, Math.ceil((paginatedPage?.count || 0) / itemsPerPage))
            : Math.max(1, Math.ceil(filteredPosts.length / itemsPerPage));
    const paginatedPosts =
        quickFilter === "all"
            ? paginatedPage?.items || []
            : filteredPosts.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const columns: TableColumn<Post>[] = [
        {
            key: "title",
            header: "Post",
            render: (_, post) => (
                <div className="max-w-md py-1">
                    <Link
                        href={`/admin/posts/${post.id}/edit`}
                        className="font-semibold text-slate-800 hover:text-indigo-600 transition-colors line-clamp-1"
                    >
                        {post.title}
                    </Link>
                    <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                        <span className="font-mono">/{post.slug}</span>
                        {post.category?.name && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium text-[10px]">
                                {post.category.name}
                            </span>
                        )}
                        <span className="uppercase text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                            {post.level}
                        </span>
                    </div>
                </div>
            ),
        },
        {
            key: "status",
            header: "Status",
            render: (_, post) => (
                <div className="space-y-1">
                    <Badge variant={statusBadgeMap[post.status] || "default"} dot>
                        {post.status}
                    </Badge>
                    {post.rejectReason && (
                        <p className="text-[10px] text-red-600 max-w-[160px] truncate" title={post.rejectReason}>
                            Reason: {post.rejectReason}
                        </p>
                    )}
                </div>
            ),
        },
        {
            key: "viewCount",
            header: "Metrics",
            render: (_, post) => (
                <div className="flex items-center gap-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1" title="Views">
                        <Eye size={13} className="text-slate-400" />
                        {formatNumber(post.viewCount || 0)}
                    </span>
                    <span className="inline-flex items-center gap-1" title="Reading time">
                        <Clock size={13} className="text-slate-400" />
                        {post.readingTime || 1}m
                    </span>
                </div>
            ),
        },
        {
            key: "created_at",
            header: "Created",
            render: (value) => (
                <span className="text-xs text-slate-500">
                    {value ? formatDate(value as string) : "—"}
                </span>
            ),
        },
        {
            key: "actions",
            header: "",
            width: "140px",
            render: (_, post) => {
                const isDeleted = Boolean((post as Post & { deletedAt?: string | null }).deletedAt);
                const dropdownItems = [
                    {
                        label: "Preview & Reactions",
                        icon: Eye,
                        onClick: () => setPreviewPostId(post.id),
                    },
                    ...(!isReviewMode && post.status === "DRAFT" && isAdmin
                        ? [
                              {
                                  label: "Publish directly",
                                  icon: Globe,
                                  onClick: () => publishPostMutation.mutate(post.id),
                              },
                              {
                                  label: "Schedule publish",
                                  icon: Calendar,
                                  onClick: () => setSchedulingPost(post),
                              },
                          ]
                        : []),
                    ...(!isReviewMode && post.status === "PENDING" && isAdmin
                        ? [
                              {
                                  label: "Schedule publish",
                                  icon: Calendar,
                                  onClick: () => setSchedulingPost(post),
                              },
                              {
                                  label: "Reject",
                                  icon: XCircle,
                                  onClick: () => setRejectingPost(post),
                              },
                          ]
                        : []),
                    ...(!isReviewMode && post.status === "SCHEDULED" && isAdmin
                        ? [
                              {
                                  label: "Cancel schedule",
                                  icon: CalendarX,
                                  onClick: () => cancelScheduleMutation.mutate(post.id),
                              },
                          ]
                        : []),
                    ...(!isReviewMode && post.status === "PUBLISHED"
                        ? [
                              {
                                  label: "Archive",
                                  icon: Archive,
                                  onClick: () => archivePostMutation.mutate(post.id),
                              },
                          ]
                        : []),
                    ...(!isReviewMode && isDeleted
                        ? [
                              {
                                  label: "Restore post",
                                  icon: RotateCcw,
                                  onClick: () => restorePostMutation.mutate(post.id),
                              },
                          ]
                        : []),
                    ...(!isReviewMode
                        ? [
                              { label: "", divider: true },
                              {
                                  label: "Delete",
                                  icon: Trash2,
                                  danger: true,
                                  onClick: () => handleOpenDelete(post),
                              },
                          ]
                        : []),
                ];

                return (
                    <div className="flex items-center justify-end gap-1">
                        {!isReviewMode && post.status === "DRAFT" && (
                            <Button
                                variant="ghost"
                                size="sm"
                                title="Submit for review"
                                onClick={() => submitPostMutation.mutate(post.id)}
                            >
                                <Send size={15} className="text-blue-600" /> Submit
                            </Button>
                        )}
                        {!isReviewMode && post.status === "PENDING" && isAdmin && (
                            <Button
                                variant="ghost"
                                size="sm"
                                title="Approve & Publish"
                                onClick={() => approvePostMutation.mutate(post.id)}
                            >
                                <CheckCircle2 size={15} className="text-emerald-600" /> Approve
                            </Button>
                        )}
                        <Link href={`/admin/posts/${post.id}/edit`}>
                            <Button variant="ghost" size="sm" title="Edit">
                                <Edit size={15} /> Edit
                            </Button>
                        </Link>
                        <Dropdown
                            trigger={
                                <Button variant="ghost" size="sm" title="More actions" aria-label="More actions">
                                    <MoreHorizontal size={15} />
                                </Button>
                            }
                            items={dropdownItems}
                        />
                    </div>
                );
            },
        },
    ];

    if (isLoading) {
        return (
            <div className="flex bg-white h-96 items-center justify-center rounded-xl shadow-sm border border-slate-200">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                    <p className="text-sm text-slate-500 font-medium">Loading posts...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-6 bg-red-50 text-red-600 rounded-xl border border-red-100">
                Error loading posts: {(error as Error).message}
            </div>
        );
    }

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Posts"
                description="Manage articles, editorial workflow, and publishing"
                icon={FileText}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Posts" },
                ]}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            variant="secondary"
                            size="sm"
                            icon={Link2}
                            onClick={() => {
                                setTokenPreviewPost(null);
                                setTokenInput("");
                                setIsTokenModalOpen(true);
                            }}
                        >
                            Preview Token
                        </Button>
                        <Button
                            variant="secondary"
                            size="sm"
                            icon={FileCode2}
                            isLoading={isLoadingSitemap}
                            onClick={handleOpenSitemap}
                        >
                            Sitemap
                        </Button>
                        <Link href="/admin/posts/create">
                            <Button icon={Plus}>New Post</Button>
                        </Link>
                    </div>
                }
            />

            <DataTableCard>
                <DataTableToolbar className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex-1 min-w-[220px]">
                            <Input
                                placeholder="Search posts by title, slug, or excerpt..."
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setCurrentPage(1);
                                }}
                                leftIcon={Search}
                                fullWidth
                            />
                        </div>
                        <div className="w-auto">
                            <Select
                                options={statusOptions}
                                value={statusFilter}
                                onChange={(val) => {
                                    setStatusFilter(val);
                                    setCurrentPage(1);
                                }}
                                fullWidth
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {isAdmin && (pendingCountData?.count ?? 0) > 0 && (
                            <button
                                onClick={() => {
                                    setStatusFilter("PENDING");
                                    setQuickFilter("all");
                                    setCurrentPage(1);
                                }}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200 transition-colors"
                            >
                                Pending Queue ({pendingCountData?.count})
                            </button>
                        )}
                        {[
                            { id: "all", label: `All (${posts.length})` },
                            {
                                id: "seo-issues",
                                label: `Missing SEO (${posts.filter((p) => !p.metaTitle || !p.metaDescription).length})`,
                                icon: AlertTriangle,
                            },
                            {
                                id: "high-perf",
                                label: `100+ Views (${posts.filter((p) => (p.viewCount || 0) >= 100).length})`,
                            },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => {
                                    setQuickFilter(tab.id as typeof quickFilter);
                                    setCurrentPage(1);
                                }}
                                className={cn(
                                    "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border",
                                    quickFilter === tab.id
                                        ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white border-indigo-600 shadow-xs"
                                        : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
                                )}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </DataTableToolbar>

                <AnimatePresence>
                    {!isReviewMode && selectedPostIds.length > 0 && (
                        <motion.div
                            variants={fadeInUp}
                            initial="initial"
                            animate="animate"
                            exit="exit"
                            className="mx-5 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-300 bg-indigo-50/80 px-4 py-2.5 shadow-2xs"
                        >
                            <span className="text-xs font-bold text-indigo-800 tabular-nums">
                                {selectedPostIds.length} selected
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                                <Button
                                    size="sm"
                                    variant="outline"
                                    icon={Send}
                                    isLoading={bulkActionLoading === "submit"}
                                    disabled={bulkActionLoading !== null}
                                    onClick={() => handleBulkAction("submit")}
                                    className="h-8 bg-white text-xs"
                                >
                                    Submit
                                </Button>
                                {isAdmin && (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        icon={Globe}
                                        isLoading={bulkActionLoading === "publish"}
                                        disabled={bulkActionLoading !== null}
                                        onClick={() => handleBulkAction("publish")}
                                        className="h-8 bg-white text-xs"
                                    >
                                        Publish
                                    </Button>
                                )}
                                <Button
                                    size="sm"
                                    variant="danger"
                                    icon={Trash2}
                                    isLoading={bulkActionLoading === "delete"}
                                    disabled={bulkActionLoading !== null}
                                    onClick={() => handleBulkAction("delete")}
                                    className="h-8 text-xs"
                                >
                                    Delete
                                </Button>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setSelectedPostIds([])}
                                    className="h-8 text-xs text-slate-600"
                                >
                                    Clear
                                </Button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <Table
                    columns={columns}
                    data={paginatedPosts}
                    keyExtractor={(post) => post.id}
                    selectable={!isReviewMode}
                    selectedKeys={selectedPostIds}
                    onSelectionChange={setSelectedPostIds}
                    emptyMessage="No posts found"
                />
                <DataTableFooter className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm text-gray-500 tabular-nums">
                        {(() => {
                            const total = quickFilter === "all" ? (paginatedPage?.count || 0) : filteredPosts.length;
                            const from = total === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
                            const to = Math.min(currentPage * itemsPerPage, total);
                            return `Showing ${from} to ${to} of ${total} results`;
                        })()}
                    </span>
                    {totalPages > 1 && (
                        <Pagination
                            currentPage={currentPage}
                            totalPages={totalPages}
                            onPageChange={setCurrentPage}
                            totalItems={quickFilter === "all" ? (paginatedPage?.count || 0) : filteredPosts.length}
                            itemsPerPage={itemsPerPage}
                        />
                    )}
                </DataTableFooter>
            </DataTableCard>

            <ConfirmDeleteModal
                isOpen={isDeleteOpen}
                onClose={() => setIsDeleteOpen(false)}
                onConfirm={handleDelete}
                title="Delete Post"
                message={`Are you sure you want to delete "${deletingPost?.title}"?`}
                isLoading={deletePostMutation.isPending}
            />

            <Modal
                isOpen={!!rejectingPost}
                onClose={() => {
                    setRejectingPost(null);
                    setRejectReason("");
                }}
                title="Reject Post"
                footer={
                    <div className="flex justify-end gap-3">
                        <Button
                            variant="ghost"
                            onClick={() => {
                                setRejectingPost(null);
                                setRejectReason("");
                            }}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleReject}
                            isLoading={rejectPostMutation.isPending}
                            disabled={rejectReason.trim().length < 5}
                        >
                            Reject Post
                        </Button>
                    </div>
                }
            >
                <div className="space-y-3">
                    <p className="text-sm text-slate-600">
                        Provide feedback for rejecting <strong>{rejectingPost?.title}</strong> (min 5 characters):
                    </p>
                    <textarea
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        rows={3}
                        placeholder="Reason for rejection (at least 5 characters)..."
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                </div>
            </Modal>

            <Modal
                isOpen={!!schedulingPost}
                onClose={() => {
                    setSchedulingPost(null);
                    setScheduledAtInput("");
                }}
                title="Schedule Post Publication"
                footer={
                    <div className="flex justify-end gap-3">
                        <Button
                            variant="ghost"
                            onClick={() => {
                                setSchedulingPost(null);
                                setScheduledAtInput("");
                            }}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSchedule}
                            isLoading={schedulePostMutation.isPending}
                            disabled={!scheduledAtInput}
                        >
                            Schedule Publish
                        </Button>
                    </div>
                }
            >
                <div className="space-y-3">
                    <p className="text-sm text-slate-600">
                        Choose a future date and time to publish <strong>{schedulingPost?.title}</strong>:
                    </p>
                    <input
                        type="datetime-local"
                        value={scheduledAtInput}
                        onChange={(e) => setScheduledAtInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                </div>
            </Modal>

            <Modal
                isOpen={!!previewPostId}
                onClose={() => setPreviewPostId(null)}
                title={previewPost?.title || "Post Preview"}
                size="lg"
            >
                {isPreviewLoading ? (
                    <div className="flex h-40 items-center justify-center">
                        <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
                    </div>
                ) : previewPost ? (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                            <div className="flex items-center gap-2">
                                <Badge variant={statusBadgeMap[previewPost.status] ?? "default"}>{previewPost.status}</Badge>
                                <span className="text-xs text-slate-400 font-mono">/{previewPost.slug}</span>
                            </div>
                            <Button
                                variant={reactions?.reacted ? "primary" : "secondary"}
                                size="sm"
                                icon={Heart}
                                isLoading={toggleReactionMutation.isPending}
                                onClick={() => toggleReactionMutation.mutate({ id: previewPost.id })}
                            >
                                {reactions?.reacted ? "Liked" : "Like"} ({reactions?.reactionCount ?? 0})
                            </Button>
                        </div>
                        {previewPost.excerpt && (
                            <p className="text-sm text-slate-600 italic">{previewPost.excerpt}</p>
                        )}
                        {relatedPosts.length > 0 && (
                            <div className="pt-3 border-t border-slate-200 space-y-2">
                                <p className="text-xs font-semibold uppercase text-slate-500">Related Posts</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {relatedPosts.map((rp) => (
                                        <Link
                                            key={rp.id}
                                            href={`/admin/posts/${rp.id}/edit`}
                                            className="p-2.5 rounded-lg border border-slate-200 hover:border-indigo-300 text-xs font-medium text-slate-700 truncate"
                                        >
                                            {rp.title}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                ) : null}
            </Modal>

            <Modal
                isOpen={isTokenModalOpen}
                onClose={() => setIsTokenModalOpen(false)}
                title="Preview Post by Signed Token"
                size="lg"
            >
                <div className="space-y-4">
                    <div className="flex gap-2">
                        <Input
                            placeholder="Paste signed preview token..."
                            value={tokenInput}
                            onChange={(e) => setTokenInput(e.target.value)}
                            fullWidth
                        />
                        <Button onClick={handleLoadTokenPreview} isLoading={isLoadingToken}>
                            Load
                        </Button>
                    </div>
                    {tokenPreviewPost && (
                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                            <div className="flex items-center justify-between">
                                <h4 className="font-semibold text-slate-800">{tokenPreviewPost.title}</h4>
                                <Badge variant={statusBadgeMap[tokenPreviewPost.status] ?? "default"}>{tokenPreviewPost.status}</Badge>
                            </div>
                            {tokenPreviewPost.excerpt && (
                                <p className="text-sm text-slate-600">{tokenPreviewPost.excerpt}</p>
                            )}
                        </div>
                    )}
                </div>
            </Modal>

            <Modal
                isOpen={sitemapXml !== null}
                onClose={() => setSitemapXml(null)}
                title="SEO Sitemap XML"
                size="lg"
            >
                <pre className="max-h-96 overflow-auto p-3 rounded-lg bg-slate-900 text-slate-100 text-xs font-mono whitespace-pre-wrap">
                    {sitemapXml}
                </pre>
            </Modal>
        </PageWrapper>
    );
}

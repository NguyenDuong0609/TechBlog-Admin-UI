"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardBody, Button, Input, Select, Badge, Dropdown } from "@/components/ui";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { AnimatePresence, motion } from "framer-motion";
import { fadeInUp } from "@/motion/variants";
import { transition } from "@/motion/transitions";
import dynamic from "next/dynamic";
import { cn, slugify } from "@/lib/utils";
import {
    normalizeTipTapContent,
} from "@/lib/editor-extensions";
import {
    Edit,
    Save,
    ArrowLeft,
    X,
    Trash2,
    Loader2,
    AlertCircle,
    Globe,
    Send,
    Eye,
    History,
    RotateCcw,
    Share2,
    ShieldCheck,
    MoreHorizontal,
    ChevronDown,
} from "lucide-react";
import {
    usePostDetail,
    useUpdatePost,
    useDeletePost,
    usePublishPost,
    useSubmitPost,
    useModerationLogs,
    usePostRevisions,
    useRestoreRevision,
    useCreatePreviewToken,
} from "@/modules/techblog/posts/hooks/usePosts";
import { usePostPreview } from "@/modules/techblog/posts/hooks/usePostPreview";
import { PostPreviewModal } from "@/components/modals/PostPreviewModal";
import { useCategoryList } from "@/modules/techblog/categories/hooks/useCategories";
import { useTagList } from "@/features/tags/hooks/useTags";
import { useAuthStore } from "@/store/auth.store";
import { getUserRoleName, type Post, type PostLevel } from "@/types/api";
import { toast } from "@/lib/toast";

const RichTextEditor = dynamic(
    () => import("@/components/ui/RichTextEditor").then((mod) => mod.RichTextEditor),
    { ssr: false }
);

const levelOptions = [
    { value: "basic", label: "Basic" },
    { value: "series", label: "Series" },
    { value: "lab", label: "Lab" },
    { value: "advanced", label: "Advanced" },
];

export default function EditPostPage() {
    const params = useParams();
    const postId = params.id as string;
    const { data: post, isLoading, error: loadError } = usePostDetail(postId);

    if (isLoading) {
        return (
            <div className="flex bg-white h-96 items-center justify-center rounded-xl shadow-sm border border-slate-200">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                    <p className="text-sm text-slate-500 font-medium">Loading post...</p>
                </div>
            </div>
        );
    }

    if (loadError || !post) {
        return (
            <div className="p-6 bg-red-50 text-red-600 rounded-xl border border-red-100">
                Error loading post: {(loadError as Error)?.message || "Post not found"}
            </div>
        );
    }

    return <EditPostForm key={post.id} post={post} postId={postId} />;
}

function EditPostForm({ post, postId }: { post: Post; postId: string }) {
    const router = useRouter();
    const user = useAuthStore((s) => s.user);
    const isAdmin = getUserRoleName(user?.role) === "Admin";

    const { data: categories = [] } = useCategoryList();
    const { data: tags = [] } = useTagList();
    const { data: moderationLogs = [] } = useModerationLogs(postId);
    const { data: revisions = [] } = usePostRevisions(postId);

    const updatePostMutation = useUpdatePost();
    const deletePostMutation = useDeletePost();
    const publishPostMutation = usePublishPost();
    const submitPostMutation = useSubmitPost();
    const restoreRevisionMutation = useRestoreRevision();
    const createPreviewTokenMutation = useCreatePreviewToken();
    const preview = usePostPreview();

    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [isDirty, setIsDirty] = useState(false);
    const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
    const [seoOpen, setSeoOpen] = useState(false);
    const [historyTab, setHistoryTab] = useState<"revisions" | "moderation">("revisions");

    const [formData, setFormData] = useState(() => ({
        title: post.title || "",
        slug: post.slug || "",
        excerpt: post.excerpt || "",
        content: normalizeTipTapContent(post.content),
        coverImage: post.coverImage || "",
        categoryId: post.categoryId || post.category?.id || "",
        level: (post.level || "basic") as PostLevel,
        tagIds: post.tags?.map((t) => t.id) || [],
        metaTitle: post.metaTitle || "",
        metaDescription: post.metaDescription || "",
    }));

    useEffect(() => {
        if (!isDirty) return;
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            e.preventDefault();
            e.returnValue = "";
        };
        window.addEventListener("beforeunload", handleBeforeUnload);
        return () => window.removeEventListener("beforeunload", handleBeforeUnload);
    }, [isDirty]);

    const categoryOptions = [
        { value: "", label: "Select a category" },
        ...categories.map((cat) => ({ value: cat.id, label: cat.name })),
    ];

    const toggleTag = (tagId: string) => {
        setFormData((prev) => ({
            ...prev,
            tagIds: prev.tagIds.includes(tagId)
                ? prev.tagIds.filter((id) => id !== tagId)
                : [...prev.tagIds, tagId],
        }));
    };

    const handleUpdate = async () => {
        setSaveError(null);
        try {
            await updatePostMutation.mutateAsync({
                id: postId,
                data: {
                    title: formData.title.trim(),
                    slug: formData.slug.trim() || undefined,
                    content: formData.content,
                    excerpt: formData.excerpt.trim() || undefined,
                    coverImage: formData.coverImage.trim() || undefined,
                    categoryId: formData.categoryId || undefined,
                    tagIds: formData.tagIds,
                    level: formData.level,
                    metaTitle: formData.metaTitle.trim() || undefined,
                    metaDescription: formData.metaDescription.trim() || undefined,
                },
            });
            setIsDirty(false);
            router.push("/admin/posts");
        } catch (err: unknown) {
            setSaveError(err instanceof Error ? err.message : "Failed to update post");
        }
    };

    const handleDelete = async () => {
        try {
            await deletePostMutation.mutateAsync(postId);
            setIsDirty(false);
            router.push("/admin/posts");
        } catch (err) {
            console.error("Failed to delete post", err);
        }
    };

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Edit Post"
                description={`Editing "${post.title}"`}
                icon={Edit}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Posts", href: "/admin/posts" },
                    { label: "Edit" },
                ]}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={post.status === "PUBLISHED" ? "success" : "warning"}>
                            {post.status}
                        </Badge>
                        {post.status === "DRAFT" && (
                            <Button
                                variant="outline"
                                icon={Send}
                                isLoading={submitPostMutation.isPending}
                                onClick={() => submitPostMutation.mutate(postId)}
                            >
                                Submit
                            </Button>
                        )}
                        {isAdmin && post.status !== "PUBLISHED" && (
                            <Button
                                variant="outline"
                                icon={Globe}
                                isLoading={publishPostMutation.isPending}
                                onClick={() => publishPostMutation.mutate(postId)}
                            >
                                Publish
                            </Button>
                        )}
                        <Button
                            icon={Save}
                            isLoading={updatePostMutation.isPending}
                            onClick={handleUpdate}
                        >
                            Save Changes
                        </Button>
                        <Dropdown
                            trigger={
                                <Button variant="outline" size="md" title="More options" aria-label="More options">
                                    <MoreHorizontal size={16} />
                                </Button>
                            }
                            items={[
                                {
                                    label: "Xem trước",
                                    icon: Eye,
                                    onClick: () => preview.openPreview(formData.title, formData.content),
                                },
                                {
                                    label: "Share Preview",
                                    icon: Share2,
                                    onClick: async () => {
                                        const res = await createPreviewTokenMutation.mutateAsync(postId);
                                        if (res?.token) {
                                            const clientOrigin =
                                                process.env.NEXT_PUBLIC_CLIENT_URL || "http://localhost:3001";
                                            const url = `${clientOrigin}/blog/preview/${res.token}`;
                                            await navigator.clipboard?.writeText(url).catch(() => {});
                                            toast.success(`Preview link copied (${res.token.slice(0, 12)}...)`);
                                        }
                                    },
                                },
                                {
                                    label: "Back",
                                    icon: ArrowLeft,
                                    onClick: () => router.back(),
                                },
                                { label: "", divider: true },
                                {
                                    label: "Delete",
                                    icon: Trash2,
                                    danger: true,
                                    onClick: () => setIsDeleteOpen(true),
                                },
                            ]}
                        />
                    </div>
                }
            />

            {post.status === "PENDING" && !isAdmin && (
                <div className="flex items-center gap-2.5 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
                    <AlertCircle size={18} className="shrink-0" />
                    <span>
                        Bài viết đang chờ duyệt (PENDING). Nếu bạn lưu chỉnh sửa, bài viết sẽ tự động rút về trạng thái DRAFT để gửi duyệt lại.
                    </span>
                </div>
            )}

            {saveError && (
                <div className="flex items-center gap-2.5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                    <AlertCircle size={18} className="shrink-0" />
                    <span>{saveError}</span>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardBody className="space-y-5">
                            <Input
                                label="Title"
                                value={formData.title}
                                onChange={(e) => {
                                    const title = e.target.value;
                                    setFormData((prev) => ({
                                        ...prev,
                                        title,
                                        slug: slugManuallyEdited ? prev.slug : slugify(title),
                                    }));
                                }}
                                fullWidth
                                required
                            />
                            <Input
                                label="Slug"
                                value={formData.slug}
                                onChange={(e) => {
                                    const slug = e.target.value;
                                    setSlugManuallyEdited(slug.trim().length > 0);
                                    setFormData((prev) => ({ ...prev, slug }));
                                }}
                                fullWidth
                            />
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-slate-700">Excerpt</label>
                                <textarea
                                    rows={2}
                                    value={formData.excerpt}
                                    onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                                    className="w-full px-4 py-2.5 rounded-lg bg-white border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-slate-700">Content</label>
                                <RichTextEditor
                                    content={formData.content}
                                    onChange={(val) => {
                                        setIsDirty(true);
                                        setFormData((prev) => ({ ...prev, content: val }));
                                    }}
                                />
                            </div>
                        </CardBody>
                    </Card>
                </div>

                <div className="space-y-6">
                    <Card>
                        <CardBody className="space-y-4">
                            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                                Classification
                            </h3>
                            <Select
                                label="Category"
                                options={categoryOptions}
                                value={formData.categoryId}
                                onChange={(val) => setFormData({ ...formData, categoryId: val })}
                                fullWidth
                            />
                            <Select
                                label="Level"
                                options={levelOptions}
                                value={formData.level}
                                onChange={(val) =>
                                    setFormData({ ...formData, level: val as PostLevel })
                                }
                                fullWidth
                            />
                            <Input
                                label="Cover Image URL"
                                value={formData.coverImage}
                                onChange={(e) => setFormData({ ...formData, coverImage: e.target.value })}
                                fullWidth
                            />
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-slate-700">Tags</label>
                                <div className="flex flex-wrap gap-2">
                                    {tags.map((tag) => {
                                        const isSelected = formData.tagIds.includes(tag.id);
                                        return (
                                            <button
                                                key={tag.id}
                                                type="button"
                                                onClick={() => toggleTag(tag.id)}
                                                className={cn(
                                                    "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full border transition-all",
                                                    isSelected
                                                        ? "bg-blue-50 border-blue-200 text-blue-700"
                                                        : "border-slate-200 text-slate-600 hover:border-slate-300"
                                                )}
                                            >
                                                {tag.name}
                                                {isSelected && <X size={12} />}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </CardBody>
                    </Card>

                    <Card>
                        <CardBody className="space-y-4">
                            <button
                                type="button"
                                onClick={() => setSeoOpen((v) => !v)}
                                className="w-full flex items-center justify-between text-left"
                            >
                                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                                    SEO Metadata
                                </h3>
                                <ChevronDown
                                    size={16}
                                    className={cn(
                                        "text-slate-400 transition-transform duration-200",
                                        seoOpen ? "rotate-180" : "rotate-0"
                                    )}
                                />
                            </button>
                            <AnimatePresence initial={false}>
                                {seoOpen && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: "auto", opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={transition}
                                        className="overflow-hidden space-y-4 pt-1"
                                    >
                                        <Input
                                            label="Meta Title"
                                            value={formData.metaTitle}
                                            onChange={(e) => setFormData({ ...formData, metaTitle: e.target.value })}
                                            fullWidth
                                        />
                                        <div className="space-y-1.5">
                                            <label className="text-sm font-medium text-slate-700">Meta Description</label>
                                            <textarea
                                                rows={3}
                                                value={formData.metaDescription}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, metaDescription: e.target.value })
                                                }
                                                className="w-full px-4 py-2.5 rounded-lg bg-white border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#3525CD]/20 focus:border-[#3525CD]"
                                            />
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </CardBody>
                    </Card>

                    <Card>
                        <CardBody className="space-y-4">
                            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                                {([
                                    { key: "revisions", label: `Revisions (${revisions.length})`, icon: History },
                                    { key: "moderation", label: `Moderation (${moderationLogs.length})`, icon: ShieldCheck },
                                ] as const).map((tab) => (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        onClick={() => setHistoryTab(tab.key)}
                                        className={cn(
                                            "relative flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors",
                                            historyTab === tab.key ? "text-slate-900" : "text-slate-500 hover:text-slate-700"
                                        )}
                                    >
                                        {historyTab === tab.key && (
                                            <motion.span
                                                layoutId="edit-post-history-tab"
                                                className="absolute inset-0 rounded-lg bg-white shadow-2xs"
                                                transition={transition}
                                            />
                                        )}
                                        <tab.icon size={12} className="relative z-10" />
                                        <span className="relative z-10">{tab.label}</span>
                                    </button>
                                ))}
                            </div>

                            <AnimatePresence mode="wait">
                                {historyTab === "revisions" ? (
                                    <motion.div
                                        key="tab-revisions"
                                        variants={fadeInUp}
                                        initial="initial"
                                        animate="animate"
                                        exit="exit"
                                    >
                                        {revisions.length === 0 ? (
                                            <p className="text-xs text-slate-400">No revisions recorded yet.</p>
                                        ) : (
                                            <div className="space-y-2 max-h-48 overflow-y-auto">
                                                {revisions.map((rev) => (
                                                    <div key={rev.id} className="flex items-center justify-between gap-2 text-xs py-1 border-b border-slate-200 last:border-0">
                                                        <div className="min-w-0">
                                                            <span className="font-semibold text-slate-700">v{rev.version}</span>
                                                            <span className="ml-1.5 text-slate-500 truncate">{rev.status}</span>
                                                            <div className="text-[10px] text-slate-400 tabular-nums">
                                                                {new Date(rev.created_at).toLocaleString()}
                                                            </div>
                                                        </div>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            title="Restore this revision"
                                                            isLoading={restoreRevisionMutation.isPending}
                                                            onClick={() =>
                                                                restoreRevisionMutation.mutate({
                                                                    id: postId,
                                                                    version: rev.version,
                                                                })
                                                            }
                                                        >
                                                            <RotateCcw size={13} />
                                                        </Button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="tab-moderation"
                                        variants={fadeInUp}
                                        initial="initial"
                                        animate="animate"
                                        exit="exit"
                                    >
                                        {moderationLogs.length === 0 ? (
                                            <p className="text-xs text-slate-400">No moderation history yet.</p>
                                        ) : (
                                            <div className="space-y-2 max-h-48 overflow-y-auto">
                                                {moderationLogs.map((log) => (
                                                    <div key={log.id} className="text-xs border-l-2 border-indigo-200 pl-2.5 py-0.5">
                                                        <div className="font-semibold text-slate-700">{log.action}</div>
                                                        {log.reason && (
                                                            <div className="text-slate-500">{log.reason}</div>
                                                        )}
                                                        <div className="text-[10px] text-slate-400 tabular-nums">
                                                            {new Date(log.created_at).toLocaleString()}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </CardBody>
                    </Card>
                </div>
            </div>

            <ConfirmDeleteModal
                isOpen={isDeleteOpen}
                onClose={() => setIsDeleteOpen(false)}
                onConfirm={handleDelete}
                title="Delete Post"
                message={`Are you sure you want to delete "${post.title}"?`}
                isLoading={deletePostMutation.isPending}
            />

            <PostPreviewModal
                isOpen={preview.isOpen}
                onClose={preview.closePreview}
                title={preview.previewTitle}
                html={preview.html}
                toc={preview.toc}
                isLoading={preview.isLoading}
                error={preview.error}
            />
        </PageWrapper>
    );
}

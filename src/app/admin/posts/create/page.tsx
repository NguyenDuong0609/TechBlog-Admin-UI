"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardBody, Button, Input, Select } from "@/components/ui";
import { AnimatePresence, motion } from "framer-motion";
import { transition } from "@/motion/transitions";
import dynamic from "next/dynamic";
import { cn, slugify } from "@/lib/utils";
import {
    EMPTY_TIPTAP_DOC,
    extractTipTapPlainText,
    type TipTapDoc,
} from "@/lib/editor-extensions";
import { FilePlus, Save, ArrowLeft, X, AlertCircle, Globe, Eye, Send, ChevronDown } from "lucide-react";
import { useCreatePost, usePublishPost, useSubmitPost } from "@/modules/techblog/posts/hooks/usePosts";
import { usePostPreview } from "@/modules/techblog/posts/hooks/usePostPreview";
import { PostPreviewModal } from "@/components/modals/PostPreviewModal";
import { useCategoryList } from "@/modules/techblog/categories/hooks/useCategories";
import { useTagList } from "@/features/tags/hooks/useTags";
import { useAuthStore } from "@/store/auth.store";
import { getUserRoleName, type PostLevel } from "@/types/api";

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

export default function CreatePostPage() {
    const router = useRouter();
    const user = useAuthStore((s) => s.user);
    const isAdmin = getUserRoleName(user?.role) === "Admin";
    const createPostMutation = useCreatePost();
    const publishPostMutation = usePublishPost();
    const submitPostMutation = useSubmitPost();
    const preview = usePostPreview();

    const { data: categories = [] } = useCategoryList();
    const { data: tags = [] } = useTagList();

    const [error, setError] = useState<string | null>(null);
    const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
    const [isDirty, setIsDirty] = useState(false);
    const [seoOpen, setSeoOpen] = useState(false);
    const [formData, setFormData] = useState({
        title: "",
        slug: "",
        excerpt: "",
        content: EMPTY_TIPTAP_DOC as TipTapDoc,
        coverImage: "",
        categoryId: "",
        level: "basic" as PostLevel,
        tagIds: [] as string[],
        metaTitle: "",
        metaDescription: "",
    });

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

    const handleSave = async (publishImmediately: boolean) => {
        setError(null);
        if (formData.title.trim().length < 5) {
            setError("Title must be at least 5 characters.");
            return;
        }
        const plainText = extractTipTapPlainText(formData.content).trim();
        if (plainText.length < 10 && formData.content.content.length === 0) {
            setError("Vui lòng nhập nội dung bài viết.");
            return;
        }

        try {
            const created = await createPostMutation.mutateAsync({
                title: formData.title.trim(),
                slug: formData.slug.trim() || undefined,
                content: formData.content,
                excerpt: formData.excerpt.trim() || undefined,
                coverImage: formData.coverImage.trim() || undefined,
                categoryId: formData.categoryId || undefined,
                tagIds: formData.tagIds.length ? formData.tagIds : undefined,
                level: formData.level,
                metaTitle: formData.metaTitle.trim() || undefined,
                metaDescription: formData.metaDescription.trim() || undefined,
            });

            if (publishImmediately && created?.id) {
                if (isAdmin) {
                    await publishPostMutation.mutateAsync(created.id);
                } else {
                    await submitPostMutation.mutateAsync(created.id);
                }
            }

            setIsDirty(false);
            router.push("/admin/posts");
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Failed to create post");
        }
    };

    const isSubmitting =
        createPostMutation.isPending ||
        publishPostMutation.isPending ||
        submitPostMutation.isPending;

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Create Post"
                description="Write and publish a new technical article"
                icon={FilePlus}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Posts", href: "/admin/posts" },
                    { label: "Create" },
                ]}
                actions={
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" icon={ArrowLeft} onClick={() => router.back()}>
                            Cancel
                        </Button>
                        <Button
                            variant="outline"
                            icon={Eye}
                            isLoading={preview.isLoading}
                            onClick={() => preview.openPreview(formData.title, formData.content)}
                        >
                            Xem trước
                        </Button>
                        <Button
                            variant="outline"
                            icon={Save}
                            isLoading={isSubmitting}
                            onClick={() => handleSave(false)}
                        >
                            Save Draft
                        </Button>
                        <Button
                            icon={isAdmin ? Globe : Send}
                            isLoading={isSubmitting}
                            onClick={() => handleSave(true)}
                        >
                            {isAdmin ? "Publish" : "Submit for Review"}
                        </Button>
                    </div>
                }
            />

            {error && (
                <div className="flex items-center gap-2.5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                    <AlertCircle size={18} className="shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardBody className="space-y-5">
                            <Input
                                label="Title"
                                placeholder="Building Scalable Realtime APIs with NestJS..."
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
                                label="Slug (optional)"
                                placeholder="auto-generated-from-title"
                                value={formData.slug}
                                onChange={(e) => {
                                    setSlugManuallyEdited(e.target.value.trim().length > 0);
                                    setFormData({ ...formData, slug: e.target.value });
                                }}
                                fullWidth
                            />
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-slate-700">Excerpt</label>
                                <textarea
                                    rows={2}
                                    placeholder="Short summary for feed previews..."
                                    value={formData.excerpt}
                                    onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                                    className="w-full px-4 py-2.5 rounded-lg bg-white border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-slate-700">Content (min 50 chars)</label>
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
                                placeholder="https://..."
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
                                    {tags.length === 0 && (
                                        <p className="text-xs text-slate-400">No tags available.</p>
                                    )}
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
                                            placeholder="Custom SEO title"
                                            value={formData.metaTitle}
                                            onChange={(e) => setFormData({ ...formData, metaTitle: e.target.value })}
                                            fullWidth
                                        />
                                        <div className="space-y-1.5">
                                            <label className="text-sm font-medium text-slate-700">Meta Description</label>
                                            <textarea
                                                rows={3}
                                                placeholder="Custom SEO description"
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
                </div>
            </div>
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

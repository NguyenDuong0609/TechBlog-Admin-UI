"use client";

import { useState } from "react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardBody, Button, Input, Modal } from "@/components/ui";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { Tags, Plus, Search, Edit, Trash2, Loader2, AlertCircle } from "lucide-react";
import { slugify } from "@/lib/utils";
import { useTagList, useCreateTag, useUpdateTag, useDeleteTag } from "@/features/tags/hooks/useTags";
import type { Tag } from "@/types/api";

const ACCESSIBLE_TAG_PALETTE = [
    { bg: "#EEF2FF", text: "#3525CD", dot: "#3525CD" }, // Indigo (#3525CD)
    { bg: "#EFF6FF", text: "#1D4ED8", dot: "#2563EB" }, // Blue
    { bg: "#ECFDF5", text: "#047857", dot: "#10B981" }, // Emerald
    { bg: "#FFFBEB", text: "#B45309", dot: "#D97706" }, // Amber
    { bg: "#FDF2F8", text: "#BE185D", dot: "#DB2777" }, // Pink
    { bg: "#F5F3FF", text: "#6D28D9", dot: "#7C3AED" }, // Violet
    { bg: "#ECFEFF", text: "#0E7490", dot: "#0891B2" }, // Cyan
];

function getAccessibleTagTheme(str: string) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return ACCESSIBLE_TAG_PALETTE[Math.abs(hash) % ACCESSIBLE_TAG_PALETTE.length];
}

export default function TagsPage() {
    const [searchQuery, setSearchQuery] = useState("");

    const { data: tags = [], isLoading, error } = useTagList();
    const createTagMutation = useCreateTag();
    const updateTagMutation = useUpdateTag();
    const deleteTagMutation = useDeleteTag();

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [editingTag, setEditingTag] = useState<Tag | null>(null);
    const [deletingTag, setDeletingTag] = useState<Tag | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

    const [formData, setFormData] = useState({ name: "", slug: "" });

    const filteredTags = tags.filter(
        (tag) =>
            tag.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            tag.slug.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleOpenCreate = () => {
        setEditingTag(null);
        setFormError(null);
        setSlugManuallyEdited(false);
        setFormData({ name: "", slug: "" });
        setIsFormOpen(true);
    };

    const handleOpenEdit = (tag: Tag) => {
        setEditingTag(tag);
        setFormError(null);
        setSlugManuallyEdited(true);
        setFormData({ name: tag.name, slug: tag.slug });
        setIsFormOpen(true);
    };

    const handleOpenDelete = (tag: Tag) => {
        setDeletingTag(tag);
        setDeleteError(null);
        setIsDeleteOpen(true);
    };

    const handleSubmit = async () => {
        setFormError(null);
        const payload = {
            name: formData.name.trim(),
            slug: formData.slug.trim() || undefined,
        };

        try {
            if (editingTag) {
                await updateTagMutation.mutateAsync({ id: editingTag.id, data: payload });
            } else {
                await createTagMutation.mutateAsync(payload);
            }
            setIsFormOpen(false);
        } catch (err: unknown) {
            setFormError(err instanceof Error ? err.message : "Failed to save tag");
        }
    };

    const handleDelete = async () => {
        if (!deletingTag) return;
        setDeleteError(null);
        try {
            await deleteTagMutation.mutateAsync(deletingTag.id);
            setIsDeleteOpen(false);
            setDeletingTag(null);
        } catch (err: unknown) {
            setDeleteError(err instanceof Error ? err.message : "Failed to delete tag");
        }
    };

    if (isLoading) {
        return (
            <div className="flex bg-white h-96 items-center justify-center rounded-xl shadow-sm border border-slate-100">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                    <p className="text-sm text-slate-500 font-medium">Loading tags...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-6 bg-red-50 text-red-600 rounded-xl border border-red-100">
                Error loading tags: {(error as Error).message}
            </div>
        );
    }

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Tags"
                description="Manage post tags and keywords"
                icon={Tags}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Tags" },
                ]}
                actions={
                    <Button icon={Plus} onClick={handleOpenCreate}>
                        Add Tag
                    </Button>
                }
            />

            <Card>
                <CardBody>
                    <div className="max-w-md">
                        <Input
                            placeholder="Search tags..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            leftIcon={Search}
                            fullWidth
                        />
                    </div>
                </CardBody>
            </Card>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredTags.map((tag) => {
                    const tagTheme = getAccessibleTagTheme(tag.name);
                    return (
                        <Card key={tag.id} className="group hover:shadow-md transition-all duration-200">
                            <CardBody className="p-4">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-3">
                                        <span
                                            className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                                            style={{ backgroundColor: tagTheme.dot }}
                                        />
                                        <div>
                                            <h3 className="font-semibold text-slate-800">{tag.name}</h3>
                                            <p className="text-xs text-slate-500">#{tag.slug}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                            onClick={() => handleOpenEdit(tag)}
                                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                                        >
                                            <Edit size={14} />
                                        </button>
                                        <button
                                            onClick={() => handleOpenDelete(tag)}
                                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                                    <span className="text-xs text-slate-500">Usage count</span>
                                    <span
                                        className="px-2.5 py-0.5 text-xs font-semibold rounded-full tabular-nums"
                                        style={{
                                            backgroundColor: tagTheme.bg,
                                            color: tagTheme.text,
                                        }}
                                    >
                                        {tag.usageCount || 0} posts
                                    </span>
                                </div>
                            </CardBody>
                        </Card>
                    );
                })}
            </div>

            {filteredTags.length === 0 && (
                <Card>
                    <CardBody className="text-center py-12 space-y-3">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                            <Tags className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-slate-800">
                                {searchQuery.trim() ? "Không tìm thấy tag phù hợp" : "Chưa có tag nào"}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                                {searchQuery.trim()
                                    ? `Không có tag nào khớp với "${searchQuery}".`
                                    : "Tạo tag đầu tiên để gắn nhãn và phân loại bài viết."}
                            </p>
                        </div>
                        <div className="pt-1">
                            {searchQuery.trim() ? (
                                <Button variant="outline" size="sm" onClick={() => setSearchQuery("")}>
                                    Xóa tìm kiếm
                                </Button>
                            ) : (
                                <Button icon={Plus} size="sm" onClick={handleOpenCreate}>
                                    Tạo tag nhanh
                                </Button>
                            )}
                        </div>
                    </CardBody>
                </Card>
            )}

            <Modal
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                title={editingTag ? "Edit Tag" : "New Tag"}
                footer={
                    <div className="flex justify-end gap-3">
                        <Button variant="ghost" onClick={() => setIsFormOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSubmit}
                            isLoading={createTagMutation.isPending || updateTagMutation.isPending}
                            disabled={!formData.name.trim()}
                        >
                            {editingTag ? "Save Changes" : "Create Tag"}
                        </Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    {formError && (
                        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 text-red-700 text-xs">
                            <AlertCircle size={15} />
                            <span>{formError}</span>
                        </div>
                    )}
                    <Input
                        label="Tag Name"
                        placeholder="e.g., NestJS"
                        value={formData.name}
                        onChange={(e) => {
                            const name = e.target.value;
                            setFormData((prev) => ({
                                ...prev,
                                name,
                                slug: slugManuallyEdited ? prev.slug : slugify(name),
                            }));
                        }}
                        fullWidth
                        required
                    />
                    <Input
                        label="Slug (optional)"
                        placeholder="nestjs"
                        value={formData.slug}
                        onChange={(e) => {
                            setSlugManuallyEdited(e.target.value.trim().length > 0);
                            setFormData({ ...formData, slug: e.target.value });
                        }}
                        fullWidth
                    />
                </div>
            </Modal>

            <ConfirmDeleteModal
                isOpen={isDeleteOpen}
                onClose={() => setIsDeleteOpen(false)}
                onConfirm={handleDelete}
                title="Delete Tag"
                message={
                    deleteError
                        ? deleteError
                        : `Are you sure you want to delete "${deletingTag?.name}"? (Only unused tags can be deleted)`
                }
                isLoading={deleteTagMutation.isPending}
            />
        </PageWrapper>
    );
}

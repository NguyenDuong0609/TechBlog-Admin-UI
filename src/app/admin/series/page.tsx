"use client";


import { projectQueryKey } from "@/lib/query-keys";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardBody, Button, Input, Modal, Badge, Select } from "@/components/ui";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { formatDate, slugify } from "@/lib/utils";
import { Layers, Plus, Edit, Trash2, Loader2, AlertCircle, ListOrdered, ArrowUp, ArrowDown, X, Search } from "lucide-react";
import { motion } from "framer-motion";
import { layoutTransition } from "@/motion/transitions";
import { seriesApi } from "@/lib/api/series.api";
import { usePostList } from "@/modules/techblog/posts/hooks/usePosts";
import { toast } from "@/lib/toast";
import type { Series } from "@/types/api";

export default function SeriesPage() {
    const queryClient = useQueryClient();
    const [scope, setScope] = useState<"all" | "my">("all");
    const { data, isLoading, error } = useQuery({
        queryKey: projectQueryKey(["series", scope]),
        queryFn: async () => {
            if (scope === "my") {
                const res = await seriesApi.getMy();
                const d = res.data;
                return Array.isArray(d) ? { items: d, total: d.length } : d;
            }
            return (await seriesApi.getAll()).data;
        },
    });

    const seriesList = data?.items || [];
    const { data: allPosts = [] } = usePostList({ limit: 100 });
    const [managingSeries, setManagingSeries] = useState<Series | null>(null);
    const [selectedPostId, setSelectedPostId] = useState("");
    const [postSearchQuery, setPostSearchQuery] = useState("");
    const [orderedPostIds, setOrderedPostIds] = useState<string[]>([]);

    const { data: seriesDetail, isLoading: isDetailLoading, refetch: refetchDetail } = useQuery({
        queryKey: projectQueryKey(["series", "detail", managingSeries?.slug]),
        queryFn: async () => (await seriesApi.getBySlug(managingSeries!.slug)).data,
        enabled: !!managingSeries?.slug,
    });

    const addPostMutation = useMutation({
        mutationFn: ({ seriesId, postId, order }: { seriesId: string; postId: string; order?: number }) =>
            seriesApi.addPost(seriesId, postId, order),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["series"]) });
            refetchDetail();
            setSelectedPostId("");
            toast.success("Post added to series");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to add post"),
    });

    const removePostMutation = useMutation({
        mutationFn: ({ seriesId, postId }: { seriesId: string; postId: string }) =>
            seriesApi.removePost(seriesId, postId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["series"]) });
            refetchDetail();
            toast.success("Post removed from series");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to remove post"),
    });

    const reorderMutation = useMutation({
        mutationFn: ({ seriesId, ids }: { seriesId: string; ids: string[] }) =>
            seriesApi.reorderPosts(seriesId, ids),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["series"]) });
            refetchDetail();
            toast.success("Series order saved");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to reorder posts"),
    });

    const createMutation = useMutation({
        mutationFn: seriesApi.create,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["series"]) });
            toast.success("Series created");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to create series"),
    });
    const updateMutation = useMutation({
        mutationFn: ({ id, payload }: { id: string; payload: { title?: string; description?: string } }) =>
            seriesApi.update(id, payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["series"]) });
            toast.success("Series updated");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to update series"),
    });
    const deleteMutation = useMutation({
        mutationFn: seriesApi.delete,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["series"]) });
            toast.success("Series deleted");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to delete series"),
    });

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editing, setEditing] = useState<Series | null>(null);
    const [deleting, setDeleting] = useState<Series | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
    const [formData, setFormData] = useState({ title: "", slug: "", description: "" });

    const openCreate = () => {
        setEditing(null);
        setFormError(null);
        setSlugManuallyEdited(false);
        setFormData({ title: "", slug: "", description: "" });
        setIsFormOpen(true);
    };

    const openEdit = (item: Series) => {
        setEditing(item);
        setFormError(null);
        setSlugManuallyEdited(true);
        setFormData({
            title: item.title,
            slug: item.slug,
            description: item.description || "",
        });
        setIsFormOpen(true);
    };

    const handleSubmit = async () => {
        setFormError(null);
        try {
            if (editing) {
                await updateMutation.mutateAsync({
                    id: editing.id,
                    payload: {
                        title: formData.title.trim(),
                        description: formData.description.trim() || undefined,
                    },
                });
            } else {
                await createMutation.mutateAsync({
                    title: formData.title.trim(),
                    slug: formData.slug.trim() || undefined,
                    description: formData.description.trim() || undefined,
                });
            }
            setIsFormOpen(false);
        } catch (err: unknown) {
            setFormError(err instanceof Error ? err.message : "Failed to save series");
        }
    };

    const handleDelete = async () => {
        if (!deleting) return;
        await deleteMutation.mutateAsync(deleting.id);
        setDeleting(null);
    };

    if (isLoading) {
        return (
            <div className="flex bg-white h-96 items-center justify-center rounded-xl shadow-sm border border-slate-200">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-6 bg-red-50 text-red-600 rounded-xl border border-red-100">
                Error loading series: {(error as Error).message}
            </div>
        );
    }

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Series"
                description="Group related posts into multi-part technical series"
                icon={Layers}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Series" },
                ]}
                actions={
                    <div className="flex items-center gap-2">
                        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                            <button
                                type="button"
                                onClick={() => setScope("all")}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md transition ${scope === "all" ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}
                            >
                                All Series
                            </button>
                            <button
                                type="button"
                                onClick={() => setScope("my")}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md transition ${scope === "my" ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}
                            >
                                My Series
                            </button>
                        </div>
                        <Button icon={Plus} onClick={openCreate}>
                            New Series
                        </Button>
                    </div>
                }
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {seriesList.map((item) => (
                    <Card key={item.id}>
                        <CardBody className="space-y-3">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <h3 className="font-semibold text-slate-800">{item.title}</h3>
                                    <p className="text-xs font-mono text-slate-400">/{item.slug}</p>
                                </div>
                                <div className="flex gap-1">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        title="Manage posts in series"
                                        onClick={() => {
                                            setManagingSeries(item);
                                            setOrderedPostIds([]);
                                        }}
                                    >
                                        <ListOrdered size={14} className="text-indigo-600" />
                                    </Button>
                                    <Button variant="ghost" size="sm" onClick={() => openEdit(item)}>
                                        <Edit size={14} />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setDeleting(item)}
                                        className="text-red-500 hover:bg-red-50"
                                    >
                                        <Trash2 size={14} />
                                    </Button>
                                </div>
                            </div>
                            <p className="text-sm text-slate-600 line-clamp-2">
                                {item.description || "No description"}
                            </p>
                            <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs text-slate-400">
                                <Badge variant="primary" size="sm">
                                    {item.seriesPosts?.length || 0} posts
                                </Badge>
                                <span>{item.created_at ? formatDate(item.created_at) : ""}</span>
                            </div>
                        </CardBody>
                    </Card>
                ))}
            </div>

            {seriesList.length === 0 && (
                <Card>
                    <CardBody className="text-center py-12 text-slate-400">
                        No series created yet.
                    </CardBody>
                </Card>
            )}

            <Modal
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                title={editing ? "Edit Series" : "New Series"}
                footer={
                    <div className="flex justify-end gap-3">
                        <Button variant="ghost" onClick={() => setIsFormOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSubmit}
                            isLoading={createMutation.isPending || updateMutation.isPending}
                            disabled={!formData.title.trim()}
                        >
                            {editing ? "Save Changes" : "Create Series"}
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
                        label="Title"
                        value={formData.title}
                        onChange={(e) => {
                            const title = e.target.value;
                            setFormData((prev) => ({
                                ...prev,
                                title,
                                slug: slugManuallyEdited || editing ? prev.slug : slugify(title),
                            }));
                        }}
                        fullWidth
                        required
                    />
                    {!editing && (
                        <Input
                            label="Slug (optional)"
                            value={formData.slug}
                            onChange={(e) => {
                                setSlugManuallyEdited(e.target.value.trim().length > 0);
                                setFormData({ ...formData, slug: e.target.value });
                            }}
                            fullWidth
                        />
                    )}
                    <Input
                        label="Description"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        fullWidth
                    />
                </div>
            </Modal>

            <ConfirmDeleteModal
                isOpen={!!deleting}
                onClose={() => setDeleting(null)}
                onConfirm={handleDelete}
                title="Delete Series"
                message={`Are you sure you want to delete "${deleting?.title}"?`}
                isLoading={deleteMutation.isPending}
            />

            <Modal
                isOpen={!!managingSeries}
                onClose={() => setManagingSeries(null)}
                title={`Manage Posts: ${managingSeries?.title || ""}`}
                size="lg"
            >
                {(() => {
                    const detailPosts = [...(seriesDetail?.seriesPosts || [])].sort(
                        (a, b) => (a.order ?? 0) - (b.order ?? 0),
                    );
                    const currentIds =
                        orderedPostIds.length > 0
                            ? orderedPostIds
                            : detailPosts.map((sp) => sp.postId || sp.post?.id || "").filter(Boolean);
                    const postById = new Map(
                        detailPosts.map((sp) => [sp.postId || sp.post?.id || "", sp]),
                    );
                    const availablePosts = allPosts.filter(
                        (p) =>
                            !currentIds.includes(p.id) &&
                            (!postSearchQuery.trim() ||
                                p.title.toLowerCase().includes(postSearchQuery.trim().toLowerCase())),
                    );

                    const moveItem = (index: number, delta: -1 | 1) => {
                        const target = index + delta;
                        if (target < 0 || target >= currentIds.length) return;
                        const next = [...currentIds];
                        const [moved] = next.splice(index, 1);
                        next.splice(target, 0, moved);
                        setOrderedPostIds(next);
                    };

                    return (
                        <div className="space-y-4">
                            <Input
                                placeholder="Filter available posts by title..."
                                value={postSearchQuery}
                                onChange={(e) => setPostSearchQuery(e.target.value)}
                                leftIcon={Search}
                                size="sm"
                                fullWidth
                            />
                            <div className="flex gap-2 items-end">
                                <div className="flex-1">
                                    <Select
                                        label="Add post to series"
                                        options={[
                                            { value: "", label: "Select a post..." },
                                            ...availablePosts.map((p) => ({ value: p.id, label: p.title })),
                                        ]}
                                        value={selectedPostId}
                                        onChange={(val) => setSelectedPostId(val)}
                                        fullWidth
                                    />
                                </div>
                                <Button
                                    icon={Plus}
                                    disabled={!selectedPostId || !managingSeries}
                                    isLoading={addPostMutation.isPending}
                                    onClick={() => {
                                        if (!managingSeries || !selectedPostId) return;
                                        addPostMutation.mutate({
                                            seriesId: managingSeries.id,
                                            postId: selectedPostId,
                                            order: currentIds.length + 1,
                                        });
                                    }}
                                >
                                    Add
                                </Button>
                            </div>

                            {isDetailLoading ? (
                                <div className="flex justify-center py-8">
                                    <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                                </div>
                            ) : currentIds.length === 0 ? (
                                <p className="text-sm text-slate-400 text-center py-6">
                                    No posts in this series yet.
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {currentIds.map((pid, idx) => {
                                        const sp = postById.get(pid);
                                        const title =
                                            sp?.post?.title ||
                                            allPosts.find((p) => p.id === pid)?.title ||
                                            pid;
                                        return (
                                            <motion.div
                                                key={pid}
                                                layout
                                                transition={layoutTransition}
                                                className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50"
                                            >
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <Badge variant="default" size="sm">
                                                        #{idx + 1}
                                                    </Badge>
                                                    <span className="text-sm font-medium text-slate-700 truncate">
                                                        {title}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-1 shrink-0">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        disabled={idx === 0}
                                                        onClick={() => moveItem(idx, -1)}
                                                    >
                                                        <ArrowUp size={14} />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        disabled={idx === currentIds.length - 1}
                                                        onClick={() => moveItem(idx, 1)}
                                                    >
                                                        <ArrowDown size={14} />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="text-red-500 hover:bg-red-50"
                                                        onClick={() =>
                                                            managingSeries &&
                                                            removePostMutation.mutate({
                                                                seriesId: managingSeries.id,
                                                                postId: pid,
                                                            })
                                                        }
                                                    >
                                                        <X size={14} />
                                                    </Button>
                                                </div>
                                            </motion.div>
                                        );
                                    })}
                                    {orderedPostIds.length > 0 && (
                                        <div className="flex justify-end pt-2">
                                            <Button
                                                size="sm"
                                                isLoading={reorderMutation.isPending}
                                                onClick={() => {
                                                    if (!managingSeries) return;
                                                    reorderMutation.mutate({
                                                        seriesId: managingSeries.id,
                                                        ids: orderedPostIds,
                                                    });
                                                    setOrderedPostIds([]);
                                                }}
                                            >
                                                Save Order
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })()}
            </Modal>
        </PageWrapper>
    );
}


"use client";


import { projectQueryKey } from "@/lib/query-keys";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardBody, Button, Input, Modal, Badge } from "@/components/ui";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { formatDate, slugify } from "@/lib/utils";
import { Layers, Plus, Edit, Trash2, Loader2, AlertCircle } from "lucide-react";
import { seriesApi } from "@/lib/api/series.api";
import { toast } from "@/lib/toast";
import type { Series } from "@/types/api";

export default function SeriesPage() {
    const queryClient = useQueryClient();
    const { data, isLoading, error } = useQuery({
        queryKey: projectQueryKey(["series"]),
        queryFn: async () => (await seriesApi.getAll()).data,
    });

    const seriesList = data?.items || [];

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
            <div className="flex bg-white h-96 items-center justify-center rounded-xl shadow-sm border border-slate-100">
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
                    <Button icon={Plus} onClick={openCreate}>
                        New Series
                    </Button>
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
                            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-400">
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
        </PageWrapper>
    );
}


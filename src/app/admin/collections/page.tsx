"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit2, FolderHeart, Globe, Loader2, Lock, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody, Input, Modal, Select } from "@/components/ui";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { motion } from "framer-motion";
import { containerVariants, fadeInUp } from "@/motion/variants";
import { collectionsApi, type CollectionItem, type CollectionLevel } from "@/lib/api/collections.api";
import { projectQueryKey } from "@/lib/query-keys";
import { toast } from "@/lib/toast";

const LEVEL_OPTIONS: { value: CollectionLevel; label: string }[] = [
    { value: "EASY", label: "Easy" },
    { value: "MEDIUM", label: "Medium" },
    { value: "HARD", label: "Hard" },
    { value: "CHAOS", label: "Chaos" },
];

export default function CollectionsPage() {
    const queryClient = useQueryClient();
    const [levelFilter, setLevelFilter] = useState<string>("");
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editing, setEditing] = useState<CollectionItem | null>(null);
    const [deleting, setDeleting] = useState<CollectionItem | null>(null);
    const [form, setForm] = useState<{
        name: string;
        description: string;
        level: CollectionLevel;
        is_public: boolean;
    }>({
        name: "",
        description: "",
        level: "CHAOS",
        is_public: true,
    });
    const [imageFile, setImageFile] = useState<File | null>(null);

    const listQuery = useQuery({
        queryKey: projectQueryKey(["collections", levelFilter]),
        queryFn: async () =>
            (
                await collectionsApi.getAll({
                    limit: 50,
                    offset: 0,
                    ...(levelFilter ? { level: [levelFilter as CollectionLevel] } : {}),
                })
            ).data,
    });

    const collections = listQuery.data?.items || [];

    const saveMutation = useMutation({
        mutationFn: async () => {
            if (editing) {
                return collectionsApi.update(editing.id, {
                    name: form.name.trim(),
                    description: form.description.trim() || undefined,
                    level: form.level,
                    is_public: form.is_public,
                });
            }
            const fd = new FormData();
            fd.append("name", form.name.trim());
            if (form.description.trim()) fd.append("description", form.description.trim());
            fd.append("level", form.level);
            fd.append("is_public", String(form.is_public));
            if (imageFile) fd.append("image", imageFile);
            return collectionsApi.create(fd);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["collections"]) });
            toast.success(editing ? "Collection updated" : "Collection created");
            setIsFormOpen(false);
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to save collection"),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: string) => collectionsApi.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["collections"]) });
            toast.success("Collection deleted");
            setDeleting(null);
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to delete collection"),
    });

    const openCreate = () => {
        setEditing(null);
        setForm({ name: "", description: "", level: "CHAOS", is_public: true });
        setImageFile(null);
        setIsFormOpen(true);
    };

    const openEdit = (item: CollectionItem) => {
        setEditing(item);
        setForm({
            name: item.name,
            description: item.description || "",
            level: item.level || "CHAOS",
            is_public: item.is_public,
        });
        setImageFile(null);
        setIsFormOpen(true);
    };

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Collections"
                description="Organize flash cards into curated study collections"
                icon={FolderHeart}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Collections" },
                ]}
                actions={
                    <div className="flex items-center gap-2">
                        <div className="w-40">
                            <Select
                                options={[{ value: "", label: "All Levels" }, ...LEVEL_OPTIONS]}
                                value={levelFilter}
                                onChange={(val) => setLevelFilter(val)}
                                fullWidth
                            />
                        </div>
                        <Button icon={Plus} onClick={openCreate}>
                            New Collection
                        </Button>
                    </div>
                }
            />

            {listQuery.isLoading ? (
                <div className="flex h-64 items-center justify-center rounded-xl bg-white border border-slate-200">
                    <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
                </div>
            ) : listQuery.error ? (
                <div className="p-6 bg-red-50 text-red-600 rounded-xl border border-red-100">
                    Error loading collections: {(listQuery.error as Error).message}
                </div>
            ) : collections.length === 0 ? (
                <Card>
                    <CardBody className="py-12 text-center text-slate-400">No collections found.</CardBody>
                </Card>
            ) : (
                <motion.div
                    variants={containerVariants}
                    initial="initial"
                    animate="animate"
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                >
                    {collections.map((item) => {
                        const coverUrl = (item as CollectionItem & { image?: string; imageUrl?: string; coverImage?: string }).image
                            || (item as CollectionItem & { imageUrl?: string }).imageUrl
                            || (item as CollectionItem & { coverImage?: string }).coverImage;

                        return (
                            <motion.div key={item.id} variants={fadeInUp}>
                                <Card className="overflow-hidden hover:-translate-y-0.5 hover:shadow-md hover:border-slate-300 transition-all duration-200 h-full">
                                    <div className="h-32 w-full bg-slate-100 border-b border-slate-200 flex items-center justify-center overflow-hidden">
                                        {coverUrl ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img src={coverUrl} alt={item.name} className="h-full w-full object-cover" />
                                        ) : (
                                            <div className="flex flex-col items-center gap-1 text-slate-300">
                                                <FolderHeart size={28} />
                                            </div>
                                        )}
                                    </div>
                                    <CardBody className="space-y-3">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <h3 className="font-semibold text-slate-800 truncate">{item.name}</h3>
                                                <div className="mt-1 flex items-center gap-1.5">
                                                    <Badge variant="primary" size="sm">
                                                        {item.level}
                                                    </Badge>
                                                    <Badge variant={item.is_public ? "success" : "default"} size="sm">
                                                        {item.is_public ? (
                                                            <span className="inline-flex items-center gap-1">
                                                                <Globe size={11} /> Public
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1">
                                                                <Lock size={11} /> Private
                                                            </span>
                                                        )}
                                                    </Badge>
                                                </div>
                                            </div>
                                            <div className="flex gap-1 shrink-0">
                                                <Button variant="ghost" size="sm" onClick={() => openEdit(item)}>
                                                    <Edit2 size={14} />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-red-500 hover:bg-red-50"
                                                    onClick={() => setDeleting(item)}
                                                >
                                                    <Trash2 size={14} />
                                                </Button>
                                            </div>
                                        </div>
                                        <p className="text-sm text-slate-600 line-clamp-2">
                                            {item.description || "No description"}
                                        </p>
                                    </CardBody>
                                </Card>
                            </motion.div>
                        );
                    })}
                </motion.div>
            )}

            <Modal
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                title={editing ? "Edit Collection" : "New Collection"}
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={() => setIsFormOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            isLoading={saveMutation.isPending}
                            disabled={!form.name.trim()}
                            onClick={() => saveMutation.mutate()}
                        >
                            {editing ? "Save Changes" : "Create Collection"}
                        </Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <Input
                        label="Name"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        fullWidth
                        required
                    />
                    <Input
                        label="Description"
                        value={form.description}
                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                        fullWidth
                    />
                    <Select
                        label="Level"
                        options={LEVEL_OPTIONS}
                        value={form.level}
                        onChange={(val) => setForm({ ...form, level: val as CollectionLevel })}
                        fullWidth
                    />
                    <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={form.is_public}
                            onChange={(e) => setForm({ ...form, is_public: e.target.checked })}
                            className="h-4 w-4 accent-indigo-600"
                        />
                        Public collection
                    </label>
                    {editing ? (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                            <span className="block text-xs font-semibold text-slate-700">Current Cover Image</span>
                            {(() => {
                                const previewUrl = (editing as CollectionItem & { image?: string; imageUrl?: string; coverImage?: string }).image
                                    || (editing as CollectionItem & { imageUrl?: string }).imageUrl
                                    || (editing as CollectionItem & { coverImage?: string }).coverImage;
                                return previewUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={previewUrl} alt={editing.name} className="h-28 w-full rounded-lg object-cover border border-slate-200" />
                                ) : (
                                    <div className="flex items-center gap-2 text-xs text-slate-400 py-2">
                                        <FolderHeart size={16} />
                                        <span>No cover image set for this collection.</span>
                                    </div>
                                );
                            })()}
                        </div>
                    ) : (
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                                Cover Image (optional)
                            </label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                                className="text-xs text-slate-600"
                            />
                        </div>
                    )}
                </div>
            </Modal>

            <ConfirmDeleteModal
                isOpen={!!deleting}
                onClose={() => setDeleting(null)}
                onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
                title="Delete Collection"
                message={`Are you sure you want to delete "${deleting?.name}"?`}
                isLoading={deleteMutation.isPending}
            />
        </PageWrapper>
    );
}


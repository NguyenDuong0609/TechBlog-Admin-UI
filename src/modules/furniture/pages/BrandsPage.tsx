"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Edit2, Loader2, Plus, Search, Tag, Trash2, Upload } from "lucide-react";
import { motion } from "framer-motion";
import { containerVariants, fadeInUp } from "@/motion/variants";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button, DataTableCard, DataTableToolbar, Input, Modal } from "@/components/ui";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { furnitureApi } from "../api";
import { useFurnitureBrands } from "../hooks";
import type { FurnitureBrand } from "../types";
import { projectQueryKey } from "@/lib/query-keys";
import { slugify } from "@/lib/utils";
import { toast } from "@/lib/toast";

export default function FurnitureBrandsPage() {
    const queryClient = useQueryClient();
    const { data: brands = [], isLoading, error } = useFurnitureBrands();
    const [search, setSearch] = useState("");
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editing, setEditing] = useState<FurnitureBrand | null>(null);
    const [deleting, setDeleting] = useState<FurnitureBrand | null>(null);
    const [slugEdited, setSlugEdited] = useState(false);
    const [uploadingLogo, setUploadingLogo] = useState(false);
    const [form, setForm] = useState({ name: "", slug: "", logo: "" });

    const filtered = brands.filter(
        (b) =>
            !search.trim() ||
            b.name.toLowerCase().includes(search.trim().toLowerCase()) ||
            b.slug.toLowerCase().includes(search.trim().toLowerCase()),
    );

    const saveMutation = useMutation({
        mutationFn: async () => {
            const payload = {
                name: form.name.trim(),
                slug: form.slug.trim(),
                logo: form.logo.trim() || null,
            };
            if (editing) return furnitureApi.brands.update(editing.id, payload);
            return furnitureApi.brands.create(payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "brands"]) });
            toast.success(editing ? "Brand updated" : "Brand created");
            setIsFormOpen(false);
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to save brand"),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => furnitureApi.brands.remove(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "brands"]) });
            toast.success("Brand deleted");
            setDeleting(null);
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to delete brand"),
    });

    const openCreate = () => {
        setEditing(null);
        setSlugEdited(false);
        setForm({ name: "", slug: "", logo: "" });
        setIsFormOpen(true);
    };

    const openEdit = (brand: FurnitureBrand) => {
        setEditing(brand);
        setSlugEdited(true);
        setForm({ name: brand.name, slug: brand.slug, logo: brand.logo || "" });
        setIsFormOpen(true);
    };

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Brands"
                description="Manage furniture brands and logos"
                icon={Tag}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/products" },
                    { label: "Brands" },
                ]}
                actions={
                    <Button icon={Plus} onClick={openCreate}>
                        Add Brand
                    </Button>
                }
            />

            <DataTableCard>
                <DataTableToolbar>
                    <div className="flex-1 min-w-[200px]">
                        <Input
                            placeholder="Search brands..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            leftIcon={Search}
                            fullWidth
                        />
                    </div>
                </DataTableToolbar>

                <div className="p-4">
                    {isLoading ? (
                        <div className="flex h-40 items-center justify-center">
                            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                        </div>
                    ) : error ? (
                        <p className="text-sm text-red-600">{(error as Error).message}</p>
                    ) : filtered.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white border border-slate-200 text-slate-400 mb-3 shadow-2xs">
                                <Tag size={22} />
                            </div>
                            <p className="text-sm font-bold text-slate-800">
                                {search.trim() ? "No matching brands" : "No brands yet"}
                            </p>
                            <p className="text-xs text-slate-500 mt-1 mb-4">
                                {search.trim()
                                    ? `No brands match "${search}".`
                                    : "Create your first furniture brand to organize products."}
                            </p>
                            {search.trim() ? (
                                <Button variant="outline" size="sm" onClick={() => setSearch("")}>
                                    Clear search
                                </Button>
                            ) : (
                                <Button icon={Plus} size="sm" onClick={openCreate}>
                                    Add Brand
                                </Button>
                            )}
                        </div>
                    ) : (
                        <motion.div
                            variants={containerVariants}
                            initial="initial"
                            animate="animate"
                            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                        >
                            {filtered.map((brand) => (
                                <motion.div
                                    key={brand.id}
                                    variants={fadeInUp}
                                    className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-3 hover:-translate-y-0.5 hover:shadow-md hover:border-slate-300 transition-all duration-200"
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        {brand.logo ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img src={brand.logo} alt={brand.name} className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-200" />
                                        ) : (
                                            <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                                                <Tag size={18} />
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <p className="font-semibold text-slate-800 truncate">{brand.name}</p>
                                            <p className="text-xs font-mono text-slate-400 truncate">/{brand.slug}</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-1 shrink-0">
                                        <Button variant="ghost" size="sm" onClick={() => openEdit(brand)}>
                                            <Edit2 size={14} /> Edit
                                        </Button>
                                        <Button variant="ghost" size="sm" className="text-red-500 hover:bg-red-50" onClick={() => setDeleting(brand)}>
                                            <Trash2 size={14} /> Delete
                                        </Button>
                                    </div>
                                </motion.div>
                            ))}
                        </motion.div>
                    )}
                </div>
            </DataTableCard>

            <Modal
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                title={editing ? "Edit Brand" : "New Brand"}
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={() => setIsFormOpen(false)}>Cancel</Button>
                        <Button
                            isLoading={saveMutation.isPending}
                            disabled={!form.name.trim() || !form.slug.trim()}
                            onClick={() => saveMutation.mutate()}
                        >
                            {editing ? "Save Changes" : "Create Brand"}
                        </Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <Input
                        label="Name"
                        value={form.name}
                        onChange={(e) => {
                            const name = e.target.value;
                            setForm((f) => ({ ...f, name, slug: slugEdited ? f.slug : slugify(name) }));
                        }}
                        fullWidth
                        required
                    />
                    <Input
                        label="Slug"
                        value={form.slug}
                        onChange={(e) => {
                            setSlugEdited(true);
                            setForm((f) => ({ ...f, slug: slugify(e.target.value) }));
                        }}
                        fullWidth
                        required
                    />
                    <div className="space-y-2">
                        <div className="flex items-end gap-3">
                            <div className="h-12 w-12 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                                {form.logo ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={form.logo} alt="Brand logo preview" className="h-full w-full object-cover" />
                                ) : (
                                    <Tag size={18} className="text-slate-400" />
                                )}
                            </div>
                            <div className="flex-1">
                                <Input
                                    label="Logo URL"
                                    value={form.logo}
                                    onChange={(e) => setForm((f) => ({ ...f, logo: e.target.value }))}
                                    fullWidth
                                />
                            </div>
                        </div>
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
                            <Upload size={14} />
                            <span>{uploadingLogo ? "Uploading..." : "Upload Logo"}</span>
                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                disabled={uploadingLogo}
                                onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    setUploadingLogo(true);
                                    try {
                                        const res = await furnitureApi.media.upload(file, "products");
                                        if (res.data?.url) setForm((f) => ({ ...f, logo: res.data.url }));
                                    } catch (err) {
                                        toast.error(err instanceof Error ? err.message : "Upload failed");
                                    } finally {
                                        setUploadingLogo(false);
                                    }
                                }}
                            />
                        </label>
                    </div>
                </div>
            </Modal>

            <ConfirmDeleteModal
                isOpen={!!deleting}
                onClose={() => setDeleting(null)}
                onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
                title="Delete Brand"
                itemName={deleting?.name}
                isLoading={deleteMutation.isPending}
            />
        </PageWrapper>
    );
}


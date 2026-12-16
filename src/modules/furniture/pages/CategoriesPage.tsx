"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import {
    Badge,
    Button,
    Card,
    CardBody,
    Input,
    Modal,
    Pagination,
    Select,
    Table,
    type TableColumn,
} from "@/components/ui";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { flattenCategories, formatDateTime } from "../format";
import {
    useCreateFurnitureCategory,
    useDeleteFurnitureCategory,
    useFurnitureCategories,
    useUpdateFurnitureCategory,
} from "../hooks";
import { slugify } from "@/lib/utils";
import { furnitureApi } from "../api";
import { toast } from "@/lib/toast";
import type { CategoryPayload, CategoryUpdatePayload } from "../api";
import type { FurnitureCategory } from "../types";
import { Edit, Eye, FolderTree, Layers, Plus, Search, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { containerVariants, fadeInUp } from "@/motion/variants";

const PAGE_SIZE = 10;

interface CategoryFormState {
    name: string;
    slug: string;
    description: string;
    image: string;
    parentId: string;
}

const emptyForm: CategoryFormState = {
    name: "",
    slug: "",
    description: "",
    image: "",
    parentId: "",
};

export default function FurnitureCategoriesPage() {
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<FurnitureCategory | null>(null);
    const [deletingCategory, setDeletingCategory] = useState<FurnitureCategory | null>(null);
    const [form, setForm] = useState<CategoryFormState>(emptyForm);
    const [slugEdited, setSlugEdited] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [uploadingImage, setUploadingImage] = useState(false);

    const { data: categories = [], isLoading, error } = useFurnitureCategories();
    const createMutation = useCreateFurnitureCategory();
    const updateMutation = useUpdateFurnitureCategory();
    const deleteMutation = useDeleteFurnitureCategory();

    const flatCategories = useMemo(() => flattenCategories(categories), [categories]);
    const filteredCategories = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return flatCategories;
        return flatCategories.filter(
            (category) =>
                category.name.toLowerCase().includes(query) ||
                category.slug.toLowerCase().includes(query),
        );
    }, [flatCategories, search]);

    const totalPages = Math.max(1, Math.ceil(filteredCategories.length / PAGE_SIZE));
    const paginatedCategories = filteredCategories.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    const parentOptions = useMemo(
        () => [
            { value: "", label: "No parent (root)" },
            ...flatCategories
                .filter((category) => category.id !== editingCategory?.id)
                .map((category) => ({
                    value: String(category.id),
                    label: `${"— ".repeat(category.depth)}${category.name}`,
                })),
        ],
        [flatCategories, editingCategory?.id],
    );

    const openCreate = () => {
        setEditingCategory(null);
        setForm(emptyForm);
        setSlugEdited(false);
        setFormError(null);
        setIsFormOpen(true);
    };

    const openEdit = (category: FurnitureCategory) => {
        setEditingCategory(category);
        setForm({
            name: category.name,
            slug: category.slug,
            description: category.description ?? "",
            image: category.image ?? "",
            parentId: category.parentId == null ? "" : String(category.parentId),
        });
        setSlugEdited(true);
        setFormError(null);
        setIsFormOpen(true);
    };

    const handleSubmit = async () => {
        setFormError(null);
        if (!form.name.trim() || !form.slug.trim()) {
            setFormError("Name and slug are required.");
            return;
        }

        const payload: CategoryPayload = {
            name: form.name.trim(),
            slug: form.slug.trim(),
            description: form.description.trim() || undefined,
            image: form.image.trim(),
            parentId: form.parentId ? Number(form.parentId) : null,
        };

        try {
            if (editingCategory) {
                await updateMutation.mutateAsync({
                    id: editingCategory.id,
                    data: payload as CategoryUpdatePayload,
                });
            } else {
                await createMutation.mutateAsync(payload);
            }
            setIsFormOpen(false);
        } catch (submitError) {
            setFormError(submitError instanceof Error ? submitError.message : "Failed to save category");
        }
    };

    const handleDelete = async () => {
        if (!deletingCategory) return;
        try {
            await deleteMutation.mutateAsync(deletingCategory.id);
            setDeletingCategory(null);
        } catch {
            // mutation toast handles the error
        }
    };

    const columns: TableColumn<(typeof flatCategories)[number]>[] = [
        {
            key: "name",
            header: "Category",
            render: (_, category) => (
                <div className="min-w-[220px]">
                    <p className="font-semibold text-slate-800">{"— ".repeat(category.depth)}{category.name}</p>
                    <p className="font-mono text-xs text-slate-500">/{category.slug}</p>
                </div>
            ),
        },
        {
            key: "description",
            header: "Description",
            render: (value) => <span className="line-clamp-1 max-w-sm text-sm text-slate-600">{String(value || "—")}</span>,
        },
        {
            key: "_count",
            header: "Products",
            align: "center",
            render: (_, category) => <Badge variant="primary">{category._count?.products ?? 0}</Badge>,
        },
        {
            key: "updatedAt",
            header: "Updated",
            render: (value) => <span className="text-xs text-slate-500">{formatDateTime(value as string)}</span>,
        },
        {
            key: "actions",
            header: "",
            width: "110px",
            render: (_, category) => (
                <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(category)} aria-label="Edit category">
                        <Edit size={16} />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:text-red-600 hover:bg-red-50"
                        onClick={() => setDeletingCategory(category)}
                        aria-label="Delete category"
                    >
                        <Trash2 size={16} />
                    </Button>
                </div>
            ),
        },
    ];

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Categories"
                description="Organize furniture products into categories"
                icon={FolderTree}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/categories" },
                    { label: "Categories" },
                ]}
                actions={
                    <Button icon={Plus} onClick={openCreate}>
                        Add Category
                    </Button>
                }
            />

            <motion.div
                variants={containerVariants}
                initial="initial"
                animate="animate"
                className="grid grid-cols-1 sm:grid-cols-3 gap-4"
            >
                <motion.div variants={fadeInUp} className="rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs flex items-center justify-between">
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Tổng danh mục</p>
                        <p className="mt-1 text-2xl font-black text-slate-900 tabular-nums">{flatCategories.length}</p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-600"><FolderTree size={18} /></div>
                </motion.div>
                <motion.div variants={fadeInUp} className="rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs flex items-center justify-between">
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Danh mục gốc</p>
                        <p className="mt-1 text-2xl font-black text-slate-900 tabular-nums">{flatCategories.filter((c) => c.depth === 0).length}</p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-100 text-slate-600"><Layers size={18} /></div>
                </motion.div>
                <motion.div variants={fadeInUp} className="rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs flex items-center justify-between">
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Đang hiển thị</p>
                        <p className="mt-1 text-2xl font-black text-slate-900 tabular-nums">{filteredCategories.length}</p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600"><Eye size={18} /></div>
                </motion.div>
            </motion.div>

            <Card>
                <CardBody className="space-y-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <Input
                            placeholder="Search categories..."
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                            leftIcon={Search}
                            className="sm:max-w-md"
                            fullWidth
                        />
                        <p className="text-sm text-slate-500">{filteredCategories.length} categories</p>
                    </div>

                    {error ? (
                        <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
                            Failed to load categories: {error instanceof Error ? error.message : "Unknown error"}
                        </div>
                    ) : !isLoading && filteredCategories.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-14 px-6 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white border border-slate-200 text-slate-400 mb-3 shadow-2xs">
                                <FolderTree size={22} />
                            </div>
                            <h3 className="text-sm font-bold text-slate-900">
                                {search.trim() ? "Không tìm thấy danh mục phù hợp" : "Chưa có danh mục nào"}
                            </h3>
                            <p className="mt-1 text-xs text-slate-500 max-w-xs">
                                {search.trim()
                                    ? `Không có danh mục nào khớp với "${search}".`
                                    : "Hãy tạo danh mục đầu tiên để sắp xếp sản phẩm."}
                            </p>
                            <div className="mt-4">
                                {search.trim() ? (
                                    <Button variant="outline" size="sm" onClick={() => setSearch("")}>
                                        Xóa tìm kiếm
                                    </Button>
                                ) : (
                                    <Button icon={Plus} size="sm" onClick={openCreate}>
                                        Tạo danh mục đầu tiên
                                    </Button>
                                )}
                            </div>
                        </div>
                    ) : (
                        <>
                            <Table
                                columns={columns}
                                data={paginatedCategories}
                                keyExtractor={(category) => category.id}
                                loading={isLoading}
                                emptyMessage="No categories found"
                                striped
                            />
                            <Pagination
                                currentPage={page}
                                totalPages={totalPages}
                                onPageChange={setPage}
                                totalItems={filteredCategories.length}
                                itemsPerPage={PAGE_SIZE}
                            />
                        </>
                    )}
                </CardBody>
            </Card>

            <Modal
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                title={editingCategory ? "Edit Category" : "Create Category"}
                footer={
                    <div className="flex justify-end gap-3">
                        <Button variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button>
                        <Button onClick={handleSubmit} isLoading={createMutation.isPending || updateMutation.isPending}>
                            {editingCategory ? "Save changes" : "Create category"}
                        </Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    {formError && <div className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">{formError}</div>}
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <Input label="Name" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value, slug: slugEdited ? current.slug : slugify(event.target.value) }))} fullWidth />
                        <Input label="Slug" value={form.slug} onChange={(event) => { setSlugEdited(true); setForm((current) => ({ ...current, slug: slugify(event.target.value) })); }} fullWidth />
                        <Select label="Parent category" value={form.parentId} onChange={(value) => setForm((current) => ({ ...current, parentId: value }))} options={parentOptions} placeholder="Select parent" fullWidth />
                        <div className="space-y-1.5">
                            <Input label="Image URL" value={form.image} onChange={(event) => setForm((current) => ({ ...current, image: event.target.value }))} fullWidth />
                            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
                                <span>{uploadingImage ? "Uploading..." : "Upload Image"}</span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    disabled={uploadingImage}
                                    onChange={async (e) => {
                                        const f = e.target.files?.[0];
                                        if (!f) return;
                                        setUploadingImage(true);
                                        try {
                                            const res = await furnitureApi.media.upload(f, "products");
                                            if (res.data?.url) setForm((c) => ({ ...c, image: res.data.url }));
                                        } catch (err) {
                                            toast.error(err instanceof Error ? err.message : "Failed to upload image");
                                        } finally {
                                            setUploadingImage(false);
                                        }
                                    }}
                                />
                            </label>
                        </div>
                    </div>
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">Description</label>
                        <textarea
                            value={form.description}
                            onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                            rows={4}
                            className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                    </div>
                </div>
            </Modal>

            <ConfirmDeleteModal
                isOpen={Boolean(deletingCategory)}
                onClose={() => setDeletingCategory(null)}
                onConfirm={handleDelete}
                title="Delete Category"
                itemName={deletingCategory?.name}
                isLoading={deleteMutation.isPending}
            />
        </PageWrapper>
    );
}

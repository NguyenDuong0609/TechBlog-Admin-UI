"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useAuthStore } from "@/store/auth.store";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import {
    Button,
    DataTableCard,
    DataTableFooter,
    DataTableToolbar,
    GlassStatCard,
    Input,
    Badge,
    Table,
    Pagination,
    Modal,
    type TableColumn,
} from "@/components/ui";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { FolderOpen, Plus, Search, Edit, Trash2, Loader2, AlertCircle, Layers, Eye } from "lucide-react";
import { motion } from "framer-motion";
import { containerVariants, fadeInUp } from "@/motion/variants";
import { slugify } from "@/lib/utils";
import {
    useCategoryList,
    useCreateCategory,
    useUpdateCategory,
    useDeleteCategory,
} from "@/modules/techblog/categories/hooks/useCategories";
import type { Category } from "@/types/api";

const FurnitureCategoriesPage = dynamic(
    () => import("@/modules/furniture/pages/CategoriesPage"),
);

function TechBlogCategoriesPage() {
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const { data: categories = [], isLoading, error } = useCategoryList();
    const createCategoryMutation = useCreateCategory();
    const updateCategoryMutation = useUpdateCategory();
    const deleteCategoryMutation = useDeleteCategory();

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);
    const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

    const [formData, setFormData] = useState({
        name: "",
        slug: "",
        description: "",
        color: "#3B82F6",
        icon: "",
    });

    const filteredCategories = categories.filter(
        (cat) =>
            cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            cat.slug.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const totalPages = Math.max(1, Math.ceil(filteredCategories.length / itemsPerPage));
    const paginatedCategories = filteredCategories.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const handleOpenCreate = () => {
        setEditingCategory(null);
        setFormError(null);
        setSlugManuallyEdited(false);
        setFormData({ name: "", slug: "", description: "", color: "#3B82F6", icon: "" });
        setIsFormOpen(true);
    };

    const handleOpenEdit = (category: Category) => {
        setEditingCategory(category);
        setFormError(null);
        setSlugManuallyEdited(true);
        setFormData({
            name: category.name,
            slug: category.slug,
            description: category.description || "",
            color: category.color || "#3B82F6",
            icon: category.icon || "",
        });
        setIsFormOpen(true);
    };

    const handleOpenDelete = (category: Category) => {
        setDeletingCategory(category);
        setIsDeleteOpen(true);
    };

    const handleSubmit = async () => {
        setFormError(null);
        const payload = {
            name: formData.name.trim(),
            slug: formData.slug.trim() || undefined,
            description: formData.description.trim() || undefined,
            color: formData.color.trim() || undefined,
            icon: formData.icon.trim() || undefined,
        };

        try {
            if (editingCategory) {
                await updateCategoryMutation.mutateAsync({
                    id: editingCategory.id,
                    data: payload,
                });
            } else {
                await createCategoryMutation.mutateAsync(payload);
            }
            setIsFormOpen(false);
        } catch (err: unknown) {
            setFormError(err instanceof Error ? err.message : "Failed to save category");
        }
    };

    const handleDelete = async () => {
        if (!deletingCategory) return;
        try {
            await deleteCategoryMutation.mutateAsync(deletingCategory.id);
            setIsDeleteOpen(false);
            setDeletingCategory(null);
        } catch (err) {
            console.error("Failed to delete category", err);
        }
    };

    const columns: TableColumn<Category>[] = [
        {
            key: "name",
            header: "Category",
            render: (_, category) => (
                <div className="flex items-center gap-3">
                    <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: category.color || "#3B82F6" }}
                    />
                    <div>
                        <p className="font-medium text-slate-800">{category.name}</p>
                        <p className="text-xs text-slate-500 font-mono">/{category.slug}</p>
                    </div>
                </div>
            ),
        },
        {
            key: "description",
            header: "Description",
            render: (value) => (
                <span className="text-sm text-slate-600 line-clamp-1 max-w-xs">
                    {(value as string) || "—"}
                </span>
            ),
        },
        {
            key: "postCount",
            header: "Posts",
            align: "center",
            render: (value) => <Badge variant="primary">{String(value || 0)}</Badge>,
        },
        {
            key: "actions",
            header: "",
            width: "120px",
            render: (_, category) => (
                <div className="flex items-center justify-end gap-2">
                    <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(category)}>
                        <Edit size={16} /> Edit
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenDelete(category)}
                        className="text-red-500 hover:text-red-600 hover:bg-red-50"
                    >
                        <Trash2 size={16} /> Delete
                    </Button>
                </div>
            ),
        },
    ];

    if (isLoading) {
        return (
            <div className="flex bg-white h-96 items-center justify-center rounded-xl shadow-sm border border-slate-200">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                    <p className="text-sm text-slate-500 font-medium">Loading categories...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-6 bg-red-50 text-red-600 rounded-xl border border-red-100">
                Error loading categories: {(error as Error).message}
            </div>
        );
    }

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Categories"
                description="Organize your blog posts into categories"
                icon={FolderOpen}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Categories" },
                ]}
                actions={
                    <Button icon={Plus} onClick={handleOpenCreate}>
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
                <motion.div variants={fadeInUp}>
                    <GlassStatCard
                        label="Tổng danh mục"
                        value={categories.length}
                        icon={FolderOpen}
                        tone="indigo"
                        footer="Tất cả danh mục hiện có"
                    />
                </motion.div>
                <motion.div variants={fadeInUp}>
                    <GlassStatCard
                        label="Danh mục gốc"
                        value={categories.length}
                        icon={Layers}
                        tone="amber"
                        footer="Cấu trúc phân cấp"
                    />
                </motion.div>
                <motion.div variants={fadeInUp}>
                    <GlassStatCard
                        label="Đang hiển thị"
                        value={filteredCategories.length}
                        icon={Eye}
                        tone="emerald"
                        footer="Kết quả theo bộ lọc"
                    />
                </motion.div>
            </motion.div>

            <DataTableCard>
                <DataTableToolbar>
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex-1 min-w-[220px]">
                            <Input
                                placeholder="Search categories..."
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setCurrentPage(1);
                                }}
                                leftIcon={Search}
                                fullWidth
                            />
                        </div>
                        <span className="text-xs font-medium text-slate-600 tabular-nums ml-auto">
                            {filteredCategories.length} categories
                        </span>
                    </div>
                </DataTableToolbar>

                {filteredCategories.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 border border-slate-200 text-slate-500 mb-3">
                            <FolderOpen size={24} />
                        </div>
                        <h3 className="text-sm font-bold text-slate-900">
                            {searchQuery.trim() ? "Không tìm thấy danh mục phù hợp" : "Chưa có danh mục nào"}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500 max-w-xs">
                            {searchQuery.trim()
                                ? `Không có danh mục nào khớp với từ khóa "${searchQuery}".`
                                : "Hãy tạo danh mục đầu tiên để phân loại bài viết."}
                        </p>
                        <div className="mt-4">
                            {searchQuery.trim() ? (
                                <Button variant="outline" size="sm" onClick={() => setSearchQuery("")}>
                                    Xóa bộ lọc tìm kiếm
                                </Button>
                            ) : (
                                <Button icon={Plus} size="sm" onClick={handleOpenCreate}>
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
                            keyExtractor={(cat) => cat.id}
                            emptyMessage="No categories found"
                        />
                        <DataTableFooter>
                            <span className="text-sm text-gray-500 tabular-nums">
                                {(() => {
                                    const total = filteredCategories.length;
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
                                    totalItems={filteredCategories.length}
                                    itemsPerPage={itemsPerPage}
                                />
                            )}
                        </DataTableFooter>
                    </>
                )}
            </DataTableCard>

            <Modal
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                title={editingCategory ? "Edit Category" : "New Category"}
                footer={
                    <div className="flex justify-end gap-3">
                        <Button variant="ghost" onClick={() => setIsFormOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSubmit}
                            isLoading={createCategoryMutation.isPending || updateCategoryMutation.isPending}
                            disabled={!formData.name.trim()}
                        >
                            {editingCategory ? "Save Changes" : "Create Category"}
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
                        label="Category Name"
                        placeholder="e.g., Backend Development"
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
                        placeholder="backend-development"
                        value={formData.slug}
                        onChange={(e) => {
                            setSlugManuallyEdited(e.target.value.trim().length > 0);
                            setFormData({ ...formData, slug: e.target.value });
                        }}
                        fullWidth
                    />
                    <Input
                        label="Description"
                        placeholder="Short category summary"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        fullWidth
                    />
                    <div className="grid grid-cols-2 gap-3">
                        <Input
                            label="Color"
                            type="color"
                            value={formData.color}
                            onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                            fullWidth
                        />
                        <Input
                            label="Icon (optional)"
                            placeholder="server"
                            value={formData.icon}
                            onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                            fullWidth
                        />
                    </div>
                </div>
            </Modal>

            <ConfirmDeleteModal
                isOpen={isDeleteOpen}
                onClose={() => setIsDeleteOpen(false)}
                onConfirm={handleDelete}
                title="Delete Category"
                message={`Are you sure you want to delete "${deletingCategory?.name}"?`}
                isLoading={deleteCategoryMutation.isPending}
            />
        </PageWrapper>
    );
}

export default function CategoriesPage() {
    const projectId = useAuthStore((state) => state.projectId);
    return projectId === "furniture" ? <FurnitureCategoriesPage /> : <TechBlogCategoriesPage />;
}

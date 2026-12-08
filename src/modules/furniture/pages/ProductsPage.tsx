"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { projectQueryKey } from "@/lib/query-keys";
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
    Toggle,
    type TableColumn,
} from "@/components/ui";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { formatMoney, flattenCategories, formatDateTime } from "../format";
import {
    useCreateFurnitureProduct,
    useDeleteFurnitureProduct,
    useFurnitureBrands,
    useFurnitureCategories,
    useFurnitureProducts,
    useUpdateFurnitureProduct,
} from "../hooks";
import { furnitureApi } from "../api";
import { slugify, cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import type { ProductPayload, ProductUpdatePayload } from "../api";
import type { FurnitureProduct } from "../types";
import {
    Edit,
    Eye,
    Loader2,
    Package,
    Plus,
    Search,
    Star,
    Trash2,
    Upload,
    X,
} from "lucide-react";

const PAGE_SIZE = 12;

interface FormImageItem {
    url: string;
    publicId?: string;
    alt?: string;
    isMain: boolean;
    sortOrder: number;
}

interface FormVariantItem {
    name: string;
    sku: string;
    price: string;
    stock: string;
    color: string;
    material: string;
}

interface ProductFormState {
    name: string;
    slug: string;
    description: string;
    price: string;
    salePrice: string;
    sku: string;
    stock: string;
    categoryId: string;
    brandId: string;
    isActive: boolean;
    isFeatured: boolean;
    images: FormImageItem[];
    variants: FormVariantItem[];
}

const emptyForm: ProductFormState = {
    name: "",
    slug: "",
    description: "",
    price: "",
    salePrice: "",
    sku: "",
    stock: "0",
    categoryId: "",
    brandId: "",
    isActive: true,
    isFeatured: false,
    images: [],
    variants: [],
};

export default function FurnitureProductsPage() {
    const [page, setPage] = useState(1);
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<"active" | "inactive">("active");
    const [categoryFilter, setCategoryFilter] = useState("all");
    const [brandFilter, setBrandFilter] = useState("all");
    const [featuredFilter, setFeaturedFilter] = useState<"all" | "true" | "false">("all");
    const [minPriceFilter, setMinPriceFilter] = useState("");
    const [maxPriceFilter, setMaxPriceFilter] = useState("");
    const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc" | "name">("newest");

    const params = useMemo(
        () => ({
            page,
            limit: PAGE_SIZE,
            search: search || undefined,
            isActive: statusFilter === "active",
            categoryId: categoryFilter === "all" ? undefined : Number(categoryFilter),
            brandId: brandFilter === "all" ? undefined : Number(brandFilter),
            isFeatured: featuredFilter === "all" ? undefined : featuredFilter === "true",
            minPrice: minPriceFilter ? Number(minPriceFilter) : undefined,
            maxPrice: maxPriceFilter ? Number(maxPriceFilter) : undefined,
            sortBy,
        }),
        [page, search, statusFilter, categoryFilter, brandFilter, featuredFilter, minPriceFilter, maxPriceFilter, sortBy],
    );

    const { data, isLoading, isFetching, error } = useFurnitureProducts(params);
    const { data: categories = [] } = useFurnitureCategories();
    const { data: brands = [] } = useFurnitureBrands();
    const createMutation = useCreateFurnitureProduct();
    const updateMutation = useUpdateFurnitureProduct();
    const deleteMutation = useDeleteFurnitureProduct();

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<FurnitureProduct | null>(null);
    const [deletingProduct, setDeletingProduct] = useState<FurnitureProduct | null>(null);
    const [form, setForm] = useState<ProductFormState>(emptyForm);
    const [slugEdited, setSlugEdited] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [newImageUrl, setNewImageUrl] = useState("");
    const [inspectProduct, setInspectProduct] = useState<FurnitureProduct | null>(null);

    const reviewsQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "product-reviews", inspectProduct?.id]),
        queryFn: async () => {
            const res = await furnitureApi.products.reviews(inspectProduct!.id);
            const d = res.data as unknown;
            if (Array.isArray(d)) return d;
            if (d && typeof d === "object" && "data" in d && Array.isArray((d as { data: unknown[] }).data)) {
                return (d as { data: unknown[] }).data;
            }
            if (d && typeof d === "object" && "items" in d && Array.isArray((d as { items: unknown[] }).items)) {
                return (d as { items: unknown[] }).items;
            }
            return [];
        },
        enabled: !!inspectProduct?.id,
    });

    const relatedQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "product-related", inspectProduct?.id]),
        queryFn: async () => (await furnitureApi.products.related(inspectProduct!.id)).data || [],
        enabled: !!inspectProduct?.id,
    });

    const flatCategories = useMemo(() => flattenCategories(categories), [categories]);
    const products = data?.data ?? [];
    const totalPages = Math.max(1, data?.meta.totalPages ?? 1);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setSearch(searchInput.trim());
            setPage(1);
        }, 350);
        return () => window.clearTimeout(timer);
    }, [searchInput]);

    const categoryOptions = useMemo(
        () => [
            { value: "all", label: "All categories" },
            ...flatCategories.map((category) => ({
                value: String(category.id),
                label: `${"— ".repeat(category.depth)}${category.name}`,
            })),
        ],
        [flatCategories],
    );

    const brandOptions = useMemo(
        () => [
            { value: "all", label: "All brands" },
            ...brands.map((brand) => ({ value: String(brand.id), label: brand.name })),
        ],
        [brands],
    );

    const openCreate = () => {
        setEditingProduct(null);
        setForm(emptyForm);
        setSlugEdited(false);
        setFormError(null);
        setIsFormOpen(true);
    };

    const openEdit = (product: FurnitureProduct) => {
        setEditingProduct(product);
        setForm({
            name: product.name,
            slug: product.slug,
            description: product.description ?? "",
            price: String(product.price ?? ""),
            salePrice: product.salePrice == null ? "" : String(product.salePrice),
            sku: product.sku ?? "",
            stock: String(product.stock ?? 0),
            categoryId: String(product.categoryId ?? ""),
            brandId: product.brandId == null ? "" : String(product.brandId),
            isActive: product.isActive,
            isFeatured: product.isFeatured,
            images: (product.images ?? []).map((img, idx) => ({
                url: img.url,
                publicId: img.publicId ?? undefined,
                alt: img.alt ?? "",
                isMain: Boolean(img.isMain),
                sortOrder: img.sortOrder ?? idx,
            })),
            variants: (product.variants ?? []).map((v) => ({
                name: v.name,
                sku: v.sku ?? "",
                price: v.price == null ? "" : String(v.price),
                stock: String(v.stock ?? 0),
                color: v.attributes?.color ?? "",
                material: v.attributes?.material ?? "",
            })),
        });
        setSlugEdited(true);
        setFormError(null);
        setIsFormOpen(true);
    };

    const handleNameChange = (value: string) => {
        setForm((current) => ({
            ...current,
            name: value,
            slug: slugEdited ? current.slug : slugify(value),
        }));
    };

    const handleImageUpload = async (file: File | undefined) => {
        if (!file) return;
        setUploadingImage(true);
        try {
            const response = await furnitureApi.media.upload(file, "products");
            const url = response.data?.url;
            const publicId = response.data?.publicId;
            if (url) {
                setForm((current) => ({
                    ...current,
                    images: [
                        ...current.images,
                        {
                            url,
                            publicId,
                            alt: current.name || "",
                            isMain: current.images.length === 0,
                            sortOrder: current.images.length,
                        },
                    ],
                }));
            }
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Failed to upload image");
        } finally {
            setUploadingImage(false);
        }
    };

    const handleSubmit = async () => {
        setFormError(null);
        const price = Number(form.price);
        const salePrice = form.salePrice.trim() ? Number(form.salePrice) : null;
        const stock = Number(form.stock);
        const categoryId = Number(form.categoryId);
        const brandId = form.brandId ? Number(form.brandId) : null;

        if (!form.name.trim() || !form.slug.trim() || !form.categoryId) {
            setFormError("Name, slug, and category are required.");
            return;
        }
        if (!Number.isFinite(price) || price <= 0) {
            setFormError("Price must be greater than 0.");
            return;
        }
        if (salePrice !== null && (!Number.isFinite(salePrice) || salePrice >= price)) {
            setFormError("Sale price must be lower than price.");
            return;
        }
        if (!Number.isInteger(stock) || stock < 0) {
            setFormError("Stock must be a non-negative integer.");
            return;
        }
        if (!Number.isInteger(categoryId) || categoryId <= 0) {
            setFormError("Please select a category.");
            return;
        }

        const payload: ProductPayload = {
            name: form.name.trim(),
            slug: form.slug.trim(),
            description: form.description.trim() || undefined,
            price,
            salePrice,
            sku: form.sku.trim() || undefined,
            stock,
            isActive: form.isActive,
            isFeatured: form.isFeatured,
            categoryId,
            brandId,
            images: form.images.length
                ? form.images.map((img, idx) => ({
                    url: img.url.trim(),
                    ...(img.publicId ? { publicId: img.publicId } : {}),
                    ...(img.alt?.trim() ? { alt: img.alt.trim() } : {}),
                    isMain: img.isMain,
                    sortOrder: idx,
                }))
                : undefined,
            variants: form.variants.length
                ? form.variants
                    .filter((v) => v.name.trim())
                    .map((v) => ({
                        name: v.name.trim(),
                        ...(v.sku.trim() ? { sku: v.sku.trim() } : {}),
                        ...(v.price.trim() && Number(v.price) > 0 ? { price: Number(v.price) } : {}),
                        stock: Math.max(0, Number(v.stock) || 0),
                        ...((v.color.trim() || v.material.trim())
                            ? {
                                attributes: {
                                    ...(v.color.trim() ? { color: v.color.trim() } : {}),
                                    ...(v.material.trim() ? { material: v.material.trim() } : {}),
                                },
                            }
                            : {}),
                    }))
                : undefined,
        };

        try {
            if (editingProduct) {
                const updatePayload = { ...payload } as ProductUpdatePayload & {
                    images?: ProductPayload["images"];
                    variants?: ProductPayload["variants"];
                };
                delete updatePayload.images;
                delete updatePayload.variants;
                if (!form.sku.trim()) updatePayload.sku = null;
                await updateMutation.mutateAsync({ id: editingProduct.id, data: updatePayload });
            } else {
                await createMutation.mutateAsync(payload);
            }
            setIsFormOpen(false);
        } catch (submitError) {
            setFormError(submitError instanceof Error ? submitError.message : "Failed to save product");
        }
    };

    const handleDelete = async () => {
        if (!deletingProduct) return;
        try {
            await deleteMutation.mutateAsync(deletingProduct.id);
            setDeletingProduct(null);
        } catch {
            // mutation toast handles the error
        }
    };

    const columns: TableColumn<FurnitureProduct>[] = [
        {
            key: "name",
            header: "Product",
            render: (_, product) => {
                const image = product.images?.find((item) => item.isMain)?.url ?? product.images?.[0]?.url;
                return (
                    <div className="flex items-center gap-3 min-w-[260px]">
                        <div className="h-11 w-11 rounded-lg bg-slate-100 overflow-hidden shrink-0">
                            {image ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={image} alt={product.name} className="h-full w-full object-cover" />
                            ) : (
                                <div className="flex h-full w-full items-center justify-center text-slate-400">
                                    <Package size={18} />
                                </div>
                            )}
                        </div>
                        <div className="min-w-0">
                            <p className="font-semibold text-slate-800 line-clamp-1">{product.name}</p>
                            <p className="text-xs text-slate-500 font-mono">/{product.slug}</p>
                            <div className="mt-1 flex flex-wrap gap-1 text-[10px]">
                                {product.category?.name && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">{product.category.name}</span>}
                                {product.brand?.name && <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-indigo-700">{product.brand.name}</span>}
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            key: "sku",
            header: "SKU",
            render: (value) => <span className="font-mono text-xs text-slate-600">{String(value || "—")}</span>,
        },
        {
            key: "sellingPrice",
            header: "Price",
            align: "right",
            render: (_, product) => {
                const sellingPrice = Number(product.sellingPrice);
                const salePrice = Number(product.salePrice);
                const price = Number(product.price);
                const displayPrice = sellingPrice > 0 ? sellingPrice : salePrice > 0 ? salePrice : price;
                const hasDiscount = displayPrice > 0 && price > displayPrice;
                return (
                    <div className="text-right">
                        <p className="font-semibold text-slate-800">{formatMoney(displayPrice)}</p>
                        {hasDiscount && (
                            <p className="text-xs text-slate-400 line-through">{formatMoney(product.price)}</p>
                        )}
                    </div>
                );
            },
        },
        {
            key: "stock",
            header: "Stock",
            align: "center",
            render: (value) => <Badge variant={Number(value) > 0 ? "info" : "danger"}>{String(value ?? 0)}</Badge>,
        },
        {
            key: "isActive",
            header: "Status",
            render: (_, product) => (
                <Badge variant={product.isActive ? "success" : "default"} dot>
                    {product.isActive ? "Active" : "Inactive"}
                </Badge>
            ),
        },
        {
            key: "isFeatured",
            header: "Featured",
            align: "center",
            render: (_, product) => (product.isFeatured ? <Badge variant="warning">Featured</Badge> : <span className="text-slate-400">—</span>),
        },
        {
            key: "avgRating",
            header: "Rating",
            align: "center",
            render: (_, product) => (
                <div className="inline-flex items-center gap-1 text-xs text-slate-600">
                    <Star size={13} className="text-amber-500 fill-amber-400" />
                    <span>{Number(product.avgRating ?? 0).toFixed(1)}</span>
                    <span className="text-slate-400">({product.reviewCount ?? 0})</span>
                </div>
            ),
        },
        {
            key: "createdAt",
            header: "Created",
            render: (value) => <span className="text-xs text-slate-500">{formatDateTime(value as string)}</span>,
        },
        {
            key: "actions",
            header: "",
            width: "140px",
            render: (_, product) => (
                <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setInspectProduct(product)} aria-label="Reviews & Related">
                        <Eye size={16} className="text-indigo-600" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => openEdit(product)} aria-label="Edit product">
                        <Edit size={16} />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:text-red-600 hover:bg-red-50"
                        onClick={() => setDeletingProduct(product)}
                        aria-label="Delete product"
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
                title="Products"
                description="Manage furniture catalog, pricing, stock, and visibility"
                icon={Package}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/products" },
                    { label: "Products" },
                ]}
                actions={
                    <Button icon={Plus} onClick={openCreate}>
                        Add Product
                    </Button>
                }
            />

            <Card>
                <CardBody className="space-y-4">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
                        <Input
                            placeholder="Search products..."
                            value={searchInput}
                            onChange={(event) => setSearchInput(event.target.value)}
                            leftIcon={Search}
                            fullWidth
                        />
                        <Select value={statusFilter} onChange={(value) => { setStatusFilter(value as typeof statusFilter); setPage(1); }} options={[
                            { value: "active", label: "Active" },
                            { value: "inactive", label: "Inactive" },
                        ]} fullWidth />
                        <Select value={categoryFilter} onChange={(value) => { setCategoryFilter(value); setPage(1); }} options={categoryOptions} fullWidth />
                        <Select value={brandFilter} onChange={(value) => { setBrandFilter(value); setPage(1); }} options={brandOptions} fullWidth />
                        <Select value={featuredFilter} onChange={(value) => { setFeaturedFilter(value as typeof featuredFilter); setPage(1); }} options={[
                            { value: "all", label: "All featured" },
                            { value: "true", label: "Featured" },
                            { value: "false", label: "Not featured" },
                        ]} fullWidth />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <Select value={sortBy} onChange={(value) => { setSortBy(value as typeof sortBy); setPage(1); }} options={[
                                { value: "newest", label: "Newest" },
                                { value: "price_asc", label: "Price: low to high" },
                                { value: "price_desc", label: "Price: high to low" },
                                { value: "name", label: "Name" },
                            ]} className="sm:w-48" />
                            <Input
                                type="number"
                                placeholder="Min price"
                                value={minPriceFilter}
                                onChange={(e) => { setMinPriceFilter(e.target.value); setPage(1); }}
                                className="w-32"
                            />
                            <Input
                                type="number"
                                placeholder="Max price"
                                value={maxPriceFilter}
                                onChange={(e) => { setMaxPriceFilter(e.target.value); setPage(1); }}
                                className="w-32"
                            />
                        </div>
                        <p className="text-sm text-slate-500">
                            {isFetching ? "Updating..." : `${data?.meta.total ?? 0} products`}
                        </p>
                    </div>

                    {error ? (
                        <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
                            Failed to load products: {error instanceof Error ? error.message : "Unknown error"}
                        </div>
                    ) : (
                        <>
                            <Table
                                columns={columns}
                                data={products}
                                keyExtractor={(product) => product.id}
                                loading={isLoading}
                                emptyMessage="No products found"
                                striped
                            />
                            <Pagination
                                currentPage={page}
                                totalPages={totalPages}
                                onPageChange={setPage}
                                totalItems={data?.meta.total}
                                itemsPerPage={PAGE_SIZE}
                            />
                        </>
                    )}
                </CardBody>
            </Card>

            <Modal
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                title={editingProduct ? "Edit Product" : "Create Product"}
                size="full"
                footer={
                    <div className="flex justify-end gap-3">
                        <Button variant="outline" onClick={() => setIsFormOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleSubmit} isLoading={createMutation.isPending || updateMutation.isPending}>
                            {editingProduct ? "Save changes" : "Create product"}
                        </Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    {formError && <div className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">{formError}</div>}
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <Input label="Name" value={form.name} onChange={(event) => handleNameChange(event.target.value)} fullWidth />
                        <Input label="Slug" value={form.slug} onChange={(event) => { setSlugEdited(true); setForm((current) => ({ ...current, slug: slugify(event.target.value) })); }} fullWidth />
                        <Input label="Price (VND)" type="number" min="0" value={form.price} onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))} fullWidth />
                        <Input label="Sale price (VND)" type="number" min="0" value={form.salePrice} onChange={(event) => setForm((current) => ({ ...current, salePrice: event.target.value }))} fullWidth />
                        <Input label="SKU" value={form.sku} onChange={(event) => setForm((current) => ({ ...current, sku: event.target.value }))} fullWidth />
                        <Input label="Stock" type="number" min="0" value={form.stock} onChange={(event) => setForm((current) => ({ ...current, stock: event.target.value }))} fullWidth />
                        <Select
                            label="Category"
                            value={form.categoryId}
                            onChange={(value) => setForm((current) => ({ ...current, categoryId: value }))}
                            options={flatCategories.map((category) => ({ value: String(category.id), label: `${"— ".repeat(category.depth)}${category.name}` }))}
                            placeholder="Select category"
                            fullWidth
                        />
                        <Select
                            label="Brand"
                            value={form.brandId}
                            onChange={(value) => setForm((current) => ({ ...current, brandId: value }))}
                            options={[{ value: "", label: "No brand" }, ...brands.map((brand) => ({ value: String(brand.id), label: brand.name }))]}
                            placeholder="Select brand"
                            fullWidth
                        />
                    </div>
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">Description</label>
                        <RichTextEditor
                            content={form.description}
                            outputFormat="html"
                            onHtmlChange={(html) => setForm((current) => ({ ...current, description: html }))}
                            placeholder="Write product description..."
                            className="min-h-[180px]"
                        />
                    </div>
                    <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold text-slate-700">Images ({form.images.length})</p>
                            <label className={cn("inline-flex cursor-pointer shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700", uploadingImage && "opacity-60")}>
                                {uploadingImage ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                                <span>{uploadingImage ? "Uploading..." : "Upload Image"}</span>
                                <input type="file" accept="image/*" className="hidden" disabled={uploadingImage} onChange={(event) => void handleImageUpload(event.target.files?.[0])} />
                            </label>
                        </div>
                        {!editingProduct && (
                            <div className="flex gap-2">
                                <Input
                                    placeholder="Or paste image URL https://..."
                                    value={newImageUrl}
                                    onChange={(e) => setNewImageUrl(e.target.value)}
                                    fullWidth
                                />
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    disabled={!newImageUrl.trim()}
                                    onClick={() => {
                                        setForm((current) => ({
                                            ...current,
                                            images: [
                                                ...current.images,
                                                {
                                                    url: newImageUrl.trim(),
                                                    alt: current.name || "",
                                                    isMain: current.images.length === 0,
                                                    sortOrder: current.images.length,
                                                },
                                            ],
                                        }));
                                        setNewImageUrl("");
                                    }}
                                >
                                    Add URL
                                </Button>
                            </div>
                        )}
                        {form.images.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {form.images.map((img, idx) => (
                                    <div key={`${img.url}-${idx}`} className="flex items-center gap-2 rounded-lg border border-slate-200 p-2 bg-slate-50">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={img.url} alt={img.alt || "Product"} className="h-12 w-12 rounded object-cover shrink-0" />
                                        <div className="min-w-0 flex-1 space-y-1">
                                            <input
                                                type="text"
                                                placeholder="Alt text"
                                                value={img.alt ?? ""}
                                                disabled={Boolean(editingProduct)}
                                                onChange={(e) =>
                                                    setForm((current) => ({
                                                        ...current,
                                                        images: current.images.map((item, i) =>
                                                            i === idx ? { ...item, alt: e.target.value } : item,
                                                        ),
                                                    }))
                                                }
                                                className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                                            />
                                            <div className="flex items-center gap-2 text-[11px]">
                                                <button
                                                    type="button"
                                                    disabled={Boolean(editingProduct)}
                                                    onClick={() =>
                                                        setForm((current) => ({
                                                            ...current,
                                                            images: current.images.map((item, i) => ({
                                                                ...item,
                                                                isMain: i === idx,
                                                            })),
                                                        }))
                                                    }
                                                    className={img.isMain ? "font-semibold text-indigo-600" : "text-slate-500"}
                                                >
                                                    {img.isMain ? "Main image" : "Set main"}
                                                </button>
                                            </div>
                                        </div>
                                        {!editingProduct && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setForm((current) => ({
                                                        ...current,
                                                        images: current.images.filter((_, i) => i !== idx),
                                                    }))
                                                }
                                                className="text-slate-400 hover:text-red-500"
                                            >
                                                <X size={14} />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                        {editingProduct && <p className="text-xs text-slate-500">Images and variants are read-only in the current update endpoint.</p>}
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold text-slate-700">Variants ({form.variants.length})</p>
                            {!editingProduct && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    icon={Plus}
                                    onClick={() =>
                                        setForm((current) => ({
                                            ...current,
                                            variants: [
                                                ...current.variants,
                                                { name: "", sku: "", price: "", stock: "0", color: "", material: "" },
                                            ],
                                        }))
                                    }
                                >
                                    Add Variant
                                </Button>
                            )}
                        </div>
                        {form.variants.map((variant, idx) => (
                            <div key={idx} className="grid grid-cols-2 sm:grid-cols-6 gap-2 rounded-lg border border-slate-200 p-2.5 bg-slate-50 items-center">
                                <input
                                    placeholder="Variant name *"
                                    value={variant.name}
                                    disabled={Boolean(editingProduct)}
                                    onChange={(e) =>
                                        setForm((c) => ({
                                            ...c,
                                            variants: c.variants.map((v, i) => (i === idx ? { ...v, name: e.target.value } : v)),
                                        }))
                                    }
                                    className="rounded border border-slate-200 bg-white px-2 py-1.5 text-xs col-span-2 sm:col-span-1"
                                />
                                <input
                                    placeholder="SKU"
                                    value={variant.sku}
                                    disabled={Boolean(editingProduct)}
                                    onChange={(e) =>
                                        setForm((c) => ({
                                            ...c,
                                            variants: c.variants.map((v, i) => (i === idx ? { ...v, sku: e.target.value } : v)),
                                        }))
                                    }
                                    className="rounded border border-slate-200 bg-white px-2 py-1.5 text-xs"
                                />
                                <input
                                    type="number"
                                    placeholder="Price"
                                    value={variant.price}
                                    disabled={Boolean(editingProduct)}
                                    onChange={(e) =>
                                        setForm((c) => ({
                                            ...c,
                                            variants: c.variants.map((v, i) => (i === idx ? { ...v, price: e.target.value } : v)),
                                        }))
                                    }
                                    className="rounded border border-slate-200 bg-white px-2 py-1.5 text-xs"
                                />
                                <input
                                    type="number"
                                    placeholder="Stock"
                                    value={variant.stock}
                                    disabled={Boolean(editingProduct)}
                                    onChange={(e) =>
                                        setForm((c) => ({
                                            ...c,
                                            variants: c.variants.map((v, i) => (i === idx ? { ...v, stock: e.target.value } : v)),
                                        }))
                                    }
                                    className="rounded border border-slate-200 bg-white px-2 py-1.5 text-xs"
                                />
                                <input
                                    placeholder="Color / Material"
                                    value={variant.color}
                                    disabled={Boolean(editingProduct)}
                                    onChange={(e) =>
                                        setForm((c) => ({
                                            ...c,
                                            variants: c.variants.map((v, i) => (i === idx ? { ...v, color: e.target.value } : v)),
                                        }))
                                    }
                                    className="rounded border border-slate-200 bg-white px-2 py-1.5 text-xs"
                                />
                                {!editingProduct && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        className="text-red-500"
                                        onClick={() =>
                                            setForm((c) => ({
                                                ...c,
                                                variants: c.variants.filter((_, i) => i !== idx),
                                            }))
                                        }
                                    >
                                        <X size={14} />
                                    </Button>
                                )}
                            </div>
                        ))}
                    </div>
                    <div className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
                        <Toggle checked={form.isActive} onChange={(checked) => setForm((current) => ({ ...current, isActive: checked }))} label="Active" description="Visible in the store" />
                        <Toggle checked={form.isFeatured} onChange={(checked) => setForm((current) => ({ ...current, isFeatured: checked }))} label="Featured" description="Show in featured collections" />
                    </div>
                </div>
            </Modal>

            <ConfirmDeleteModal
                isOpen={Boolean(deletingProduct)}
                onClose={() => setDeletingProduct(null)}
                onConfirm={handleDelete}
                title="Delete Product"
                itemName={deletingProduct?.name}
                isLoading={deleteMutation.isPending}
            />

            <Modal
                isOpen={Boolean(inspectProduct)}
                onClose={() => setInspectProduct(null)}
                title={inspectProduct ? `Reviews & Related: ${inspectProduct.name}` : "Product Insights"}
                size="lg"
            >
                <div className="space-y-5 text-sm">
                    <div>
                        <h4 className="font-semibold text-slate-800 mb-2">Customer Reviews</h4>
                        {reviewsQuery.isLoading ? (
                            <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                        ) : (reviewsQuery.data || []).length === 0 ? (
                            <p className="text-xs text-slate-400">No reviews for this product yet.</p>
                        ) : (
                            <div className="space-y-2 max-h-52 overflow-y-auto">
                                {(reviewsQuery.data as Array<{ id: number; rating: number; comment?: string; user?: { name?: string; email?: string } }>).map((rev) => (
                                    <div key={rev.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-semibold text-slate-700">{rev.user?.name || rev.user?.email || "Customer"}</span>
                                            <Badge variant="warning" size="sm">{rev.rating} ★</Badge>
                                        </div>
                                        {rev.comment && <p className="text-xs text-slate-600">{rev.comment}</p>}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    <div>
                        <h4 className="font-semibold text-slate-800 mb-2">Related Products</h4>
                        {relatedQuery.isLoading ? (
                            <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                        ) : (relatedQuery.data || []).length === 0 ? (
                            <p className="text-xs text-slate-400">No related products found.</p>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {relatedQuery.data!.map((rp) => (
                                    <div key={rp.id} className="p-2.5 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                                        <span className="font-medium text-slate-700 truncate">{rp.name}</span>
                                        <span className="font-semibold text-slate-800 shrink-0">{formatMoney(rp.sellingPrice ?? rp.price)}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </Modal>
        </PageWrapper>
    );
}

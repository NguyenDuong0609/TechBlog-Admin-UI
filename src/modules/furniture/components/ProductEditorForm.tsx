"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import {
    Badge,
    Button,
    Card,
    CardBody,
    Input,
    Select,
    Toggle,
} from "@/components/ui";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { flattenCategories } from "../format";
import {
    useCreateFurnitureProduct,
    useFurnitureBrands,
    useFurnitureCategories,
    useUpdateFurnitureProduct,
} from "../hooks";
import { furnitureApi, type ProductPayload, type ProductUpdatePayload } from "../api";
import type { FurnitureProduct } from "../types";
import { cn, slugify } from "@/lib/utils";
import { toast } from "@/lib/toast";
import {
    AlertCircle,
    ArrowLeft,
    Image as ImageIcon,
    Loader2,
    Package,
    Plus,
    Save,
    Trash2,
    Upload,
    X,
} from "lucide-react";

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

function buildInitialState(product?: FurnitureProduct): ProductFormState {
    if (!product) {
        return {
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
    }

    return {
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
    };
}

export function ProductEditorForm({ product }: { product?: FurnitureProduct }) {
    const router = useRouter();
    const isEdit = Boolean(product);
    const { data: categories = [] } = useFurnitureCategories();
    const { data: brands = [] } = useFurnitureBrands();
    const createMutation = useCreateFurnitureProduct();
    const updateMutation = useUpdateFurnitureProduct();

    const [form, setForm] = useState<ProductFormState>(() => buildInitialState(product));
    const [slugEdited, setSlugEdited] = useState(isEdit);
    const [formError, setFormError] = useState<string | null>(null);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [newImageUrl, setNewImageUrl] = useState("");

    const flatCategories = useMemo(() => flattenCategories(categories), [categories]);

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
                          ...(v.color.trim() || v.material.trim()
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
            if (product) {
                const updatePayload = { ...payload } as ProductUpdatePayload & {
                    images?: ProductPayload["images"];
                    variants?: ProductPayload["variants"];
                };
                delete updatePayload.images;
                delete updatePayload.variants;
                if (!form.sku.trim()) updatePayload.sku = null;
                await updateMutation.mutateAsync({ id: product.id, data: updatePayload });
            } else {
                await createMutation.mutateAsync(payload);
            }
            router.push("/admin/products");
        } catch (submitError) {
            setFormError(submitError instanceof Error ? submitError.message : "Failed to save product");
        }
    };

    const isSaving = createMutation.isPending || updateMutation.isPending;

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title={isEdit ? "Edit Product" : "Create Product"}
                description={
                    isEdit
                        ? `Editing "${product?.name}"`
                        : "Add a new furniture product with gallery, pricing, and variants"
                }
                icon={Package}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/products" },
                    { label: "Products", href: "/admin/products" },
                    { label: isEdit ? "Edit" : "Create" },
                ]}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        {product && (
                            <Badge variant={product.isActive ? "success" : "default"} dot>
                                {product.isActive ? "Active" : "Inactive"}
                            </Badge>
                        )}
                        <Link href="/admin/products">
                            <Button variant="outline" icon={ArrowLeft}>
                                Back
                            </Button>
                        </Link>
                        <Button icon={Save} isLoading={isSaving} onClick={handleSubmit}>
                            {isEdit ? "Save Changes" : "Create Product"}
                        </Button>
                    </div>
                }
            />

            {formError && (
                <div className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <AlertCircle size={18} className="shrink-0" />
                    <span>{formError}</span>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* Left Column (2/3) */}
                <div className="lg:col-span-2 min-w-0 space-y-6">
                    {/* Basic Information */}
                    <Card noPadding className="overflow-hidden">
                        <div className="flex items-center gap-2.5 bg-gradient-to-r from-indigo-50 to-indigo-100/60 border-b border-indigo-200 px-6 py-3.5">
                            <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-950">
                                Basic Information
                            </h3>
                        </div>
                        <CardBody className="p-6 space-y-5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 [&>*]:min-w-0">
                                <Input
                                    label="Product Name"
                                    placeholder="e.g. Nordic Oak Dining Chair"
                                    value={form.name}
                                    onChange={(e) => handleNameChange(e.target.value)}
                                    fullWidth
                                    required
                                />
                                <Input
                                    label="Slug"
                                    placeholder="nordic-oak-dining-chair"
                                    value={form.slug}
                                    onChange={(e) => {
                                        setSlugEdited(true);
                                        setForm((current) => ({ ...current, slug: slugify(e.target.value) }));
                                    }}
                                    fullWidth
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-slate-700">Description</label>
                                <RichTextEditor
                                    content={form.description}
                                    outputFormat="html"
                                    onHtmlChange={(html) =>
                                        setForm((current) => ({ ...current, description: html }))
                                    }
                                    placeholder="Write detailed product description, dimensions, and materials..."
                                    className="min-h-[220px]"
                                />
                            </div>
                        </CardBody>
                    </Card>

                    {/* Media Gallery */}
                    <Card noPadding className="overflow-hidden">
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-sky-50 to-sky-100/60 border-b border-sky-200 px-6 py-3.5">
                            <div className="flex items-center gap-2.5">
                                <ImageIcon size={16} className="text-sky-600" />
                                <h3 className="text-xs font-bold uppercase tracking-wider text-sky-950">
                                    Media Gallery ({form.images.length})
                                </h3>
                            </div>
                            {!isEdit && (
                                <label
                                    className={cn(
                                        "inline-flex cursor-pointer shrink-0 items-center gap-2 rounded-lg border border-sky-300 bg-white hover:bg-sky-100/60 px-3 py-1.5 text-xs font-semibold text-sky-900 transition-colors",
                                        uploadingImage && "opacity-60 pointer-events-none",
                                        )}
                                    >
                                        {uploadingImage ? (
                                            <Loader2 size={14} className="animate-spin" />
                                        ) : (
                                            <Upload size={14} />
                                        )}
                                        <span>{uploadingImage ? "Uploading..." : "Upload Image"}</span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            disabled={uploadingImage}
                                            onChange={(e) => void handleImageUpload(e.target.files?.[0])}
                                        />
                                    </label>
                                )}
                            </div>
                            <CardBody className="p-6 space-y-4">

                            {!isEdit && (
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

                            {form.images.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-8 text-center text-xs text-slate-400">
                                    No product images added yet.
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                    {form.images.map((img, idx) => (
                                        <div
                                            key={`${img.url}-${idx}`}
                                            className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col"
                                        >
                                            <div className="relative h-32 bg-slate-100">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={img.url}
                                                    alt={img.alt || "Product"}
                                                    className="h-full w-full object-cover"
                                                />
                                                {img.isMain && (
                                                    <span className="absolute left-2 top-2 rounded-md bg-[#3525CD] px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                                                        Main
                                                    </span>
                                                )}
                                                {!isEdit && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setForm((current) => ({
                                                                ...current,
                                                                images: current.images.filter((_, i) => i !== idx),
                                                            }))
                                                        }
                                                        aria-label="Remove image"
                                                        className="absolute right-2 top-2 rounded-full bg-white/90 p-1 text-slate-500 hover:text-red-600 shadow-xs"
                                                    >
                                                        <X size={13} />
                                                    </button>
                                                )}
                                            </div>
                                            <div className="p-2.5 space-y-2">
                                                <input
                                                    type="text"
                                                    placeholder="Alt text"
                                                    value={img.alt ?? ""}
                                                    disabled={isEdit}
                                                    onChange={(e) =>
                                                        setForm((current) => ({
                                                            ...current,
                                                            images: current.images.map((item, i) =>
                                                                i === idx ? { ...item, alt: e.target.value } : item,
                                                            ),
                                                        }))
                                                    }
                                                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                                                />
                                                {!img.isMain && !isEdit && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setForm((current) => ({
                                                                ...current,
                                                                images: current.images.map((item, i) => ({
                                                                    ...item,
                                                                    isMain: i === idx,
                                                                })),
                                                            }))
                                                        }
                                                        className="text-[11px] font-semibold text-[#3525CD] hover:underline"
                                                    >
                                                        Set as Main
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                            {isEdit && (
                                <p className="text-xs text-slate-400">
                                    Images are read-only in the current product update endpoint.
                                </p>
                            )}
                        </CardBody>
                    </Card>

                    {/* Variants (2-row clean cards, zero horizontal overflow) */}
                    <Card noPadding className="overflow-hidden">
                        <div className="flex items-center justify-between bg-gradient-to-r from-amber-50 to-amber-100/60 border-b border-amber-200 px-6 py-3.5">
                            <div className="flex items-center gap-2.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-amber-600" />
                                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-950">
                                    Specifications &amp; Variants ({form.variants.length})
                                </h3>
                            </div>
                            {!isEdit && (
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
                            <CardBody className="p-6 space-y-4">

                            {form.variants.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-6 text-center text-xs text-slate-400">
                                    No variants added. Add variants for different sizes, colors, or materials.
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {form.variants.map((variant, idx) => (
                                        <div
                                            key={idx}
                                            className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
                                        >
                                            {/* Row 1: Variant Name, SKU, Color, Material */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 [&>*]:min-w-0">
                                                <Input
                                                    label="Variant Name"
                                                    placeholder="e.g. Walnut / Large"
                                                    value={variant.name}
                                                    disabled={isEdit}
                                                    onChange={(e) =>
                                                        setForm((c) => ({
                                                            ...c,
                                                            variants: c.variants.map((v, i) =>
                                                                i === idx ? { ...v, name: e.target.value } : v,
                                                            ),
                                                        }))
                                                    }
                                                    size="sm"
                                                    fullWidth
                                                />
                                                <Input
                                                    label="SKU"
                                                    placeholder="SKU-001"
                                                    value={variant.sku}
                                                    disabled={isEdit}
                                                    onChange={(e) =>
                                                        setForm((c) => ({
                                                            ...c,
                                                            variants: c.variants.map((v, i) =>
                                                                i === idx ? { ...v, sku: e.target.value } : v,
                                                            ),
                                                        }))
                                                    }
                                                    size="sm"
                                                    fullWidth
                                                />
                                                <Input
                                                    label="Color"
                                                    placeholder="e.g. Natural Oak"
                                                    value={variant.color}
                                                    disabled={isEdit}
                                                    onChange={(e) =>
                                                        setForm((c) => ({
                                                            ...c,
                                                            variants: c.variants.map((v, i) =>
                                                                i === idx ? { ...v, color: e.target.value } : v,
                                                            ),
                                                        }))
                                                    }
                                                    size="sm"
                                                    fullWidth
                                                />
                                                <Input
                                                    label="Material"
                                                    placeholder="e.g. Solid Wood"
                                                    value={variant.material}
                                                    disabled={isEdit}
                                                    onChange={(e) =>
                                                        setForm((c) => ({
                                                            ...c,
                                                            variants: c.variants.map((v, i) =>
                                                                i === idx ? { ...v, material: e.target.value } : v,
                                                            ),
                                                        }))
                                                    }
                                                    size="sm"
                                                    fullWidth
                                                />
                                            </div>

                                            {/* Row 2: Price, Stock, Delete */}
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end [&>*]:min-w-0">
                                                <Input
                                                    label="Price (VND)"
                                                    type="number"
                                                    placeholder="Override price"
                                                    value={variant.price}
                                                    disabled={isEdit}
                                                    onChange={(e) =>
                                                        setForm((c) => ({
                                                            ...c,
                                                            variants: c.variants.map((v, i) =>
                                                                i === idx ? { ...v, price: e.target.value } : v,
                                                            ),
                                                        }))
                                                    }
                                                    size="sm"
                                                    fullWidth
                                                />
                                                <Input
                                                    label="Stock"
                                                    type="number"
                                                    placeholder="0"
                                                    value={variant.stock}
                                                    disabled={isEdit}
                                                    onChange={(e) =>
                                                        setForm((c) => ({
                                                            ...c,
                                                            variants: c.variants.map((v, i) =>
                                                                i === idx ? { ...v, stock: e.target.value } : v,
                                                            ),
                                                        }))
                                                    }
                                                    size="sm"
                                                    fullWidth
                                                />
                                                <div className="flex justify-end">
                                                    {!isEdit && (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="ghost"
                                                            icon={Trash2}
                                                            className="text-red-500 hover:bg-red-50 hover:text-red-600"
                                                            onClick={() =>
                                                                setForm((c) => ({
                                                                    ...c,
                                                                    variants: c.variants.filter((_, i) => i !== idx),
                                                                }))
                                                            }
                                                        >
                                                            Remove
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                            {isEdit && (
                                <p className="text-xs text-slate-400">
                                    Variants are read-only in the current product update endpoint.
                                </p>
                            )}
                        </CardBody>
                    </Card>
                </div>

                {/* Right Column (1/3) */}
                <div className="min-w-0 space-y-6 lg:sticky lg:top-24">
                    {/* Pricing & Inventory */}
                    <Card noPadding className="overflow-hidden">
                        <div className="flex items-center gap-2.5 bg-gradient-to-r from-emerald-50 to-emerald-100/60 border-b border-emerald-200 px-6 py-3.5">
                            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-950">
                                Pricing &amp; Inventory
                            </h3>
                        </div>
                        <CardBody className="p-6 space-y-4 bg-emerald-50/30">
                            <Input
                                label="Regular Price (VND)"
                                type="number"
                                min="0"
                                placeholder="1500000"
                                value={form.price}
                                onChange={(e) => setForm((c) => ({ ...c, price: e.target.value }))}
                                fullWidth
                                required
                            />
                            <Input
                                label="Sale Price (VND)"
                                type="number"
                                min="0"
                                placeholder="Optional discount price"
                                value={form.salePrice}
                                onChange={(e) => setForm((c) => ({ ...c, salePrice: e.target.value }))}
                                fullWidth
                            />
                            <Input
                                label="SKU"
                                placeholder="FURN-001"
                                value={form.sku}
                                onChange={(e) => setForm((c) => ({ ...c, sku: e.target.value }))}
                                fullWidth
                            />
                            <Input
                                label="Stock Quantity"
                                type="number"
                                min="0"
                                value={form.stock}
                                onChange={(e) => setForm((c) => ({ ...c, stock: e.target.value }))}
                                fullWidth
                                required
                            />
                        </CardBody>
                    </Card>

                    {/* Organization */}
                    <Card noPadding className="overflow-hidden">
                        <div className="flex items-center gap-2.5 bg-gradient-to-r from-violet-50 to-violet-100/60 border-b border-violet-200 px-6 py-3.5">
                            <span className="h-2.5 w-2.5 rounded-full bg-violet-600" />
                            <h3 className="text-xs font-bold uppercase tracking-wider text-violet-950">
                                Organization
                            </h3>
                        </div>
                        <CardBody className="p-6 space-y-4">
                            <Select
                                label="Category"
                                value={form.categoryId}
                                onChange={(value) => setForm((c) => ({ ...c, categoryId: value }))}
                                options={flatCategories.map((category) => ({
                                    value: String(category.id),
                                    label: `${"— ".repeat(category.depth)}${category.name}`,
                                }))}
                                placeholder="Select category"
                                fullWidth
                            />
                            <Select
                                label="Brand"
                                value={form.brandId}
                                onChange={(value) => setForm((c) => ({ ...c, brandId: value }))}
                                options={[
                                    { value: "", label: "No brand" },
                                    ...brands.map((brand) => ({
                                        value: String(brand.id),
                                        label: brand.name,
                                    })),
                                ]}
                                placeholder="Select brand"
                                fullWidth
                            />
                        </CardBody>
                    </Card>

                    {/* Visibility */}
                    <Card noPadding className="overflow-hidden">
                        <div className="flex items-center gap-2.5 bg-gradient-to-r from-slate-100 to-slate-200/70 border-b border-slate-200 px-6 py-3.5">
                            <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                                Publishing Visibility
                            </h3>
                        </div>
                        <CardBody className="p-6 space-y-4">
                            <Toggle
                                checked={form.isActive}
                                onChange={(checked) => setForm((c) => ({ ...c, isActive: checked }))}
                                label="Active Listing"
                                description="Visible in the online store"
                            />
                            <Toggle
                                checked={form.isFeatured}
                                onChange={(checked) => setForm((c) => ({ ...c, isFeatured: checked }))}
                                label="Featured Product"
                                description="Highlight in featured collections"
                            />
                        </CardBody>
                    </Card>
                </div>
            </div>
        </PageWrapper>
    );
}


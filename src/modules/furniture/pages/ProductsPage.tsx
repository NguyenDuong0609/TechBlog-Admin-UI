"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { projectQueryKey } from "@/lib/query-keys";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import {
    Badge,
    Button,
    DataTableCard,
    DataTableFooter,
    DataTableToolbar,
    GlassStatCard,
    type GlassStatTone,
    Input,
    Modal,
    Pagination,
    Select,
    Table,
    type TableColumn,
} from "@/components/ui";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { formatMoney, flattenCategories, formatDateTime } from "../format";
import {
    useDeleteFurnitureProduct,
    useFurnitureBrands,
    useFurnitureCategories,
    useFurnitureProducts,
    useUpdateFurnitureProduct,
} from "../hooks";
import { furnitureApi } from "../api";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import type { FurnitureProduct } from "../types";
import {
    AlertTriangle,
    Boxes,
    CheckCircle2,
    Download,
    Edit,
    Eye,
    Loader2,
    Package,
    Plus,
    PowerOff,
    RotateCcw,
    Search,
    SlidersHorizontal,
    Star,
    Trash2,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { containerVariants, fadeInUp } from "@/motion/variants";
import { transition } from "@/motion/transitions";

const PAGE_SIZE = 12;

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
    const updateMutation = useUpdateFurnitureProduct();
    const deleteMutation = useDeleteFurnitureProduct();

    const [deletingProduct, setDeletingProduct] = useState<FurnitureProduct | null>(null);
    const [inspectProduct, setInspectProduct] = useState<FurnitureProduct | null>(null);
    const [selectedProductIds, setSelectedProductIds] = useState<Array<string | number>>([]);
    const [isBulkStockOpen, setIsBulkStockOpen] = useState(false);
    const [bulkStockValue, setBulkStockValue] = useState("10");
    const [bulkUpdating, setBulkUpdating] = useState(false);
    const [showMoreFilters, setShowMoreFilters] = useState(false);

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
    const products = useMemo(() => data?.data ?? [], [data?.data]);
    const totalPages = Math.max(1, data?.meta.totalPages ?? 1);

    const kpis = useMemo(() => {
        const total = data?.meta.total ?? products.length;
        const activeCount = products.filter((p) => p.isActive).length;
        const lowStockCount = products.filter((p) => (p.stock ?? 0) <= 5).length;
        const avgRating =
            products.length > 0
                ? (products.reduce((sum, p) => sum + Number(p.avgRating ?? 0), 0) / products.length).toFixed(1)
                : "0.0";
        return { total, activeCount, lowStockCount, avgRating };
    }, [data?.meta.total, products]);

    const handleBulkStatusOrDelete = async (action: "activate" | "deactivate" | "delete") => {
        if (selectedProductIds.length === 0) return;
        setBulkUpdating(true);
        try {
            const ids = selectedProductIds.map((id) => Number(id));
            if (action === "delete") {
                await Promise.all(ids.map((id) => deleteMutation.mutateAsync(id)));
                toast.success(`Deleted ${ids.length} product(s)`);
            } else {
                const isActive = action === "activate";
                await Promise.all(
                    ids.map((id) => updateMutation.mutateAsync({ id, data: { isActive } })),
                );
                toast.success(
                    isActive
                        ? `Activated ${ids.length} product(s)`
                        : `Deactivated ${ids.length} product(s)`,
                );
            }
            setSelectedProductIds([]);
        } catch {
            // mutation toast handles error
        } finally {
            setBulkUpdating(false);
        }
    };

    const handleResetFilters = () => {
        setSearchInput("");
        setSearch("");
        setStatusFilter("active");
        setCategoryFilter("all");
        setBrandFilter("all");
        setFeaturedFilter("all");
        setMinPriceFilter("");
        setMaxPriceFilter("");
        setSortBy("newest");
        setPage(1);
    };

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

    const handleDelete = async () => {
        if (!deletingProduct) return;
        try {
            await deleteMutation.mutateAsync(deletingProduct.id);
            setDeletingProduct(null);
        } catch {
            // mutation toast handles the error
        }
    };

    const handleBulkStockUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        const stockNum = Number(bulkStockValue);
        if (!Number.isFinite(stockNum) || stockNum < 0) {
            toast.error("Please enter a valid non-negative stock number");
            return;
        }
        setBulkUpdating(true);
        try {
            await Promise.all(
                selectedProductIds.map((id) =>
                    updateMutation.mutateAsync({ id: Number(id), data: { stock: stockNum } })
                )
            );
            toast.success(`Updated stock to ${stockNum} for ${selectedProductIds.length} product(s)`);
            setSelectedProductIds([]);
            setIsBulkStockOpen(false);
        } catch {
            // mutation toast handles the error
        } finally {
            setBulkUpdating(false);
        }
    };

    const handleExportSelected = () => {
        const selectedSet = new Set(selectedProductIds);
        const rows = products.filter((p) => selectedSet.has(p.id));
        if (rows.length === 0) return;
        const headers = ["id", "name", "sku", "price", "stock", "status"];
        const csvLines = [
            headers.join(","),
            ...rows.map((p) =>
                [
                    p.id,
                    `"${String(p.name).replace(/"/g, '""')}"`,
                    `"${String(p.sku ?? "").replace(/"/g, '""')}"`,
                    p.sellingPrice ?? p.price ?? 0,
                    p.stock ?? 0,
                    p.isActive ? "Active" : "Inactive",
                ].join(",")
            ),
        ];
        const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `furniture-products-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        toast.success(`Exported ${rows.length} product(s)`);
    };

    const columns: TableColumn<FurnitureProduct>[] = [
        {
            key: "name",
            header: "Product",
            render: (_, product) => {
                const image = product.images?.find((item) => item.isMain)?.url ?? product.images?.[0]?.url;
                const variantCount = product.variants?.length ?? 0;
                return (
                    <div className="flex items-center gap-3 min-w-[260px]">
                        <div className="h-10 w-10 rounded-lg border border-slate-300 bg-slate-100 overflow-hidden shrink-0">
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
                            <Link
                                href={`/admin/products/${product.id}/edit`}
                                className="font-semibold text-slate-800 hover:text-[#3525CD] transition-colors line-clamp-1"
                            >
                                {product.name}
                            </Link>
                            <p className="text-xs text-slate-500 font-mono truncate">/{product.slug}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px]">
                                {product.brand?.name && (
                                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-medium text-indigo-700">
                                        {product.brand.name}
                                    </span>
                                )}
                                {variantCount > 0 && (
                                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600 tabular-nums">
                                        {variantCount} {variantCount === 1 ? "variant" : "variants"}
                                    </span>
                                )}
                                {product.category?.name && (
                                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">
                                        {product.category.name}
                                    </span>
                                )}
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
            render: (value) => {
                const qty = Number(value ?? 0);
                const pct = Math.min(100, Math.max(0, Math.round((qty / 30) * 100)));
                const barColor =
                    qty <= 0 ? "bg-rose-500" : qty <= 5 ? "bg-amber-500" : "bg-emerald-500";
                return (
                    <div className="inline-flex flex-col items-center gap-1 min-w-[68px]">
                        <Badge variant={qty <= 0 ? "danger" : qty <= 5 ? "warning" : "success"} size="sm">
                            {qty}
                        </Badge>
                        <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-200">
                            <div
                                style={{ width: `${qty <= 0 ? 100 : Math.max(pct, 12)}%` }}
                                className={cn("h-full rounded-full transition-all", barColor)}
                            />
                        </div>
                    </div>
                );
            },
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
            header: "Actions",
            align: "right",
            width: "190px",
            render: (_, product) => (
                <div className="flex justify-end gap-1.5">
                    <Button variant="ghost" size="sm" icon={Eye} onClick={() => setInspectProduct(product)} aria-label="Reviews & Related">
                        Reviews
                    </Button>
                    <Link href={`/admin/products/${product.id}/edit`}>
                        <Button variant="outline" size="sm" icon={Edit}>
                            Edit
                        </Button>
                    </Link>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                        onClick={() => setDeletingProduct(product)}
                        aria-label="Delete product"
                    >
                        <Trash2 size={15} /> Delete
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
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Products" },
                ]}
                actions={
                    <Link href="/admin/products/create">
                        <Button icon={Plus}>
                            Create Product
                        </Button>
                    </Link>
                }
            />

            <motion.div
                variants={containerVariants}
                initial="initial"
                animate="animate"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
            >
                {([
                    {
                        label: "Total Products",
                        value: kpis.total,
                        icon: Package,
                        tone: "indigo" as GlassStatTone,
                        footer: "Catalog items",
                        badge: "All SKUs",
                    },
                    {
                        label: "Active Listings",
                        value: kpis.activeCount,
                        icon: CheckCircle2,
                        tone: "emerald" as GlassStatTone,
                        footer: "Visible in store",
                        badge: "Published",
                    },
                    {
                        label: "Low Stock (<= 5)",
                        value: kpis.lowStockCount,
                        icon: AlertTriangle,
                        tone: "rose" as GlassStatTone,
                        footer: "Needs restock",
                        badge: kpis.lowStockCount > 0 ? "Alert" : "Healthy",
                    },
                    {
                        label: "Avg Rating",
                        value: kpis.avgRating,
                        icon: Star,
                        tone: "amber" as GlassStatTone,
                        footer: "Customer reviews",
                        badge: "Score",
                    },
                ]).map((kpi) => (
                    <motion.div key={kpi.label} variants={fadeInUp}>
                        <GlassStatCard
                            label={kpi.label}
                            value={kpi.value}
                            icon={kpi.icon}
                            tone={kpi.tone}
                            footer={kpi.footer}
                            badge={kpi.badge}
                        />
                    </motion.div>
                ))}
            </motion.div>

            <DataTableCard>
                <DataTableToolbar className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex-1 min-w-[220px]">
                            <Input
                                placeholder="Search products..."
                                value={searchInput}
                                onChange={(event) => setSearchInput(event.target.value)}
                                leftIcon={Search}
                                fullWidth
                            />
                        </div>
                        <div className="w-auto">
                            <Select value={statusFilter} onChange={(value) => { setStatusFilter(value as typeof statusFilter); setPage(1); }} options={[
                                { value: "active", label: "Active" },
                                { value: "inactive", label: "Inactive" },
                            ]} fullWidth />
                        </div>
                        <div className="w-auto">
                            <Select value={categoryFilter} onChange={(value) => { setCategoryFilter(value); setPage(1); }} options={categoryOptions} fullWidth />
                        </div>
                        <div className="w-auto">
                            <Select value={brandFilter} onChange={(value) => { setBrandFilter(value); setPage(1); }} options={brandOptions} fullWidth />
                        </div>
                        <div className="w-auto">
                            <Select value={sortBy} onChange={(value) => { setSortBy(value as typeof sortBy); setPage(1); }} options={[
                                { value: "newest", label: "Newest" },
                                { value: "price_asc", label: "Price: low to high" },
                                { value: "price_desc", label: "Price: high to low" },
                                { value: "name", label: "Name" },
                            ]} fullWidth />
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <Button
                                size="sm"
                                variant="outline"
                                icon={SlidersHorizontal}
                                onClick={() => setShowMoreFilters((v) => !v)}
                            >
                                More Filters
                            </Button>
                            {(featuredFilter !== "all" || minPriceFilter || maxPriceFilter || searchInput || categoryFilter !== "all" || brandFilter !== "all") && (
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    icon={RotateCcw}
                                    onClick={handleResetFilters}
                                >
                                    Reset
                                </Button>
                            )}
                        </div>
                        <p className="text-xs font-medium text-slate-600 tabular-nums">
                            {isFetching ? "Updating..." : `${data?.meta.total ?? 0} products`}
                        </p>
                    </div>
                    <AnimatePresence initial={false}>
                        {showMoreFilters && (
                            <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={transition}
                                className="overflow-hidden"
                            >
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200">
                                    <Select
                                        label="Featured"
                                        value={featuredFilter}
                                        onChange={(value) => { setFeaturedFilter(value as typeof featuredFilter); setPage(1); }}
                                        options={[
                                            { value: "all", label: "All featured" },
                                            { value: "true", label: "Featured" },
                                            { value: "false", label: "Not featured" },
                                        ]}
                                        fullWidth
                                    />
                                    <Input
                                        label="Min price"
                                        type="number"
                                        placeholder="0"
                                        value={minPriceFilter}
                                        onChange={(e) => { setMinPriceFilter(e.target.value); setPage(1); }}
                                        fullWidth
                                    />
                                    <Input
                                        label="Max price"
                                        type="number"
                                        placeholder="Any"
                                        value={maxPriceFilter}
                                        onChange={(e) => { setMaxPriceFilter(e.target.value); setPage(1); }}
                                        fullWidth
                                    />
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </DataTableToolbar>

                {error ? (
                    <div className="m-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                        Failed to load products: {error instanceof Error ? error.message : "Unknown error"}
                    </div>
                ) : (
                    <>
                            <AnimatePresence>
                                {selectedProductIds.length > 0 && (
                                    <motion.div
                                        variants={fadeInUp}
                                        initial="initial"
                                        animate="animate"
                                        exit="exit"
                                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#3525CD]/25 bg-[#3525CD]/5 px-4 py-2.5"
                                    >
                                        <span className="text-xs font-bold text-[#3525CD] tabular-nums">
                                            {selectedProductIds.length} selected
                                        </span>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                icon={CheckCircle2}
                                                disabled={bulkUpdating}
                                                onClick={() => handleBulkStatusOrDelete("activate")}
                                                className="h-8 bg-white text-xs"
                                            >
                                                Activate
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                icon={PowerOff}
                                                disabled={bulkUpdating}
                                                onClick={() => handleBulkStatusOrDelete("deactivate")}
                                                className="h-8 bg-white text-xs"
                                            >
                                                Deactivate
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                icon={Boxes}
                                                disabled={bulkUpdating}
                                                onClick={() => setIsBulkStockOpen(true)}
                                                className="h-8 bg-white text-xs"
                                            >
                                                Update Stock
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                icon={Download}
                                                disabled={bulkUpdating}
                                                onClick={handleExportSelected}
                                                className="h-8 bg-white text-xs"
                                            >
                                                Export Selected
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="danger"
                                                icon={Trash2}
                                                disabled={bulkUpdating}
                                                onClick={() => handleBulkStatusOrDelete("delete")}
                                                className="h-8 text-xs"
                                            >
                                                Delete
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => setSelectedProductIds([])}
                                                className="h-8 text-xs text-slate-500"
                                            >
                                                Clear
                                            </Button>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                            <Table
                                columns={columns}
                                data={products}
                                keyExtractor={(product) => product.id}
                                selectable
                                selectedKeys={selectedProductIds}
                                onSelectionChange={setSelectedProductIds}
                                loading={isLoading}
                                emptyMessage="No products found"
                                striped
                            />
                        <DataTableFooter>
                            <Pagination
                                currentPage={page}
                                totalPages={totalPages}
                                onPageChange={setPage}
                                totalItems={data?.meta.total}
                                itemsPerPage={PAGE_SIZE}
                            />
                        </DataTableFooter>
                        </>
                    )}
            </DataTableCard>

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

            <Modal
                isOpen={isBulkStockOpen}
                onClose={() => setIsBulkStockOpen(false)}
                title={`Update Stock (${selectedProductIds.length} selected)`}
                size="sm"
            >
                <form onSubmit={handleBulkStockUpdate} className="space-y-4">
                    <Input
                        label="New Stock Quantity"
                        type="number"
                        min={0}
                        value={bulkStockValue}
                        onChange={(e) => setBulkStockValue(e.target.value)}
                        fullWidth
                        required
                    />
                    <div className="flex justify-end gap-2 pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsBulkStockOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" isLoading={bulkUpdating}>
                            Apply Stock
                        </Button>
                    </div>
                </form>
            </Modal>
        </PageWrapper>
    );
}

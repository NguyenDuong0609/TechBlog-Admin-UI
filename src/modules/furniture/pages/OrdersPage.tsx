"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { projectQueryKey } from "@/lib/query-keys";
import { furnitureApi } from "../api";
import { toast } from "@/lib/toast";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import {
    Badge,
    Button,
    Card,
    CardBody,
    DataTableCard,
    DataTableFooter,
    DataTableToolbar,
    DateRangeCluster,
    Drawer,
    GlassStatCard,
    Input,
    Modal,
    Pagination,
    Select,
    Table,
    type TableColumn,
} from "@/components/ui";
import {
    formatDateTime,
    formatMoney,
    orderStatusVariant,
    paymentStatusVariant,
} from "../format";
import {
    useFurnitureOrderDashboard,
    useFurnitureOrders,
    useUpdateFurnitureOrderStatus,
} from "../hooks";
import type { FurnitureOrder, FurnitureOrderStatus } from "../types";
import { Check, ClipboardList, Download, Eye, FileSpreadsheet, Loader2, PackageCheck, RotateCcw, Search, ShoppingCart, Users } from "lucide-react";
import { motion } from "framer-motion";
import { transition } from "@/motion/transitions";
import { cn } from "@/lib/utils";
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip as ChartTooltip,
} from "recharts";

const PAGE_SIZE = 10;

const statusOptions: Array<{ value: FurnitureOrderStatus | "all"; label: string }> = [
    { value: "all", label: "All statuses" },
    { value: "PENDING", label: "Pending" },
    { value: "CONFIRMED", label: "Confirmed" },
    { value: "PROCESSING", label: "Processing" },
    { value: "SHIPPING", label: "Shipping" },
    { value: "DELIVERED", label: "Delivered" },
    { value: "CANCELLED", label: "Cancelled" },
    { value: "REFUNDED", label: "Refunded" },
];

const ORDER_FLOW_STEPS: FurnitureOrderStatus[] = [
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "SHIPPING",
    "DELIVERED",
];

const nextStatusOptions: FurnitureOrderStatus[] = [
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "SHIPPING",
    "DELIVERED",
    "CANCELLED",
    "REFUNDED",
];

export default function FurnitureOrdersPage() {
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState<"orders" | "returns" | "analytics">("orders");
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<FurnitureOrderStatus | "all">("all");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [selectedOrder, setSelectedOrder] = useState<FurnitureOrder | null>(null);
    const [nextStatus, setNextStatus] = useState<FurnitureOrderStatus>("PENDING");
    const [statusNote, setStatusNote] = useState("");
    const [exportingCsv, setExportingCsv] = useState(false);
    const [exportingExcel, setExportingExcel] = useState(false);
    const [pendingReturnAction, setPendingReturnAction] = useState<{
        id: number;
        status: "APPROVED" | "REJECTED";
    } | null>(null);
    const [returnAdminNote, setReturnAdminNote] = useState("");

    const returnRequestsQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "return-requests"]),
        queryFn: async () => (await furnitureApi.orders.returnRequests({ page: 1, limit: 50 })).data as {
            data?: Array<{ id: number; orderId: number; reason: string; status: string; adminNote?: string; createdAt: string }>;
            items?: Array<{ id: number; orderId: number; reason: string; status: string; adminNote?: string; createdAt: string }>;
        },
        enabled: activeTab === "returns",
    });

    const revenueQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "orders-revenue"]),
        queryFn: async () => (await furnitureApi.orders.revenueReport({ groupBy: "day" })).data,
        enabled: activeTab === "analytics",
    });

    const topProductsQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "orders-top-products"]),
        queryFn: async () => (await furnitureApi.orders.topProductsReport({ limit: 10 })).data,
        enabled: activeTab === "analytics",
    });

    const updateReturnMutation = useMutation({
        mutationFn: ({ id, status: nextRetStatus, adminNote }: { id: number; status: string; adminNote?: string }) =>
            furnitureApi.orders.updateReturnRequest(id, { status: nextRetStatus, adminNote }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "return-requests"]) });
            toast.success("Return request updated");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to update return request"),
    });

    const confirmCodMutation = useMutation({
        mutationFn: (orderId: number) => furnitureApi.orders.confirmCod(orderId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "orders"]) });
            toast.success("COD payment confirmed");
            setSelectedOrder(null);
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to confirm COD"),
    });

    const handleExportServerCsv = async () => {
        setExportingCsv(true);
        try {
            const res = await fetch(`/api/proxy/admin/orders/export?${new URLSearchParams({
                ...(status !== "all" ? { status } : {}),
                ...(from ? { from } : {}),
                ...(to ? { to } : {}),
            }).toString()}`);
            if (!res.ok) throw new Error(`Export failed (${res.status})`);
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to export CSV");
        } finally {
            setExportingCsv(false);
        }
    };

    const handleExportServerExcel = async () => {
        setExportingExcel(true);
        try {
            const res = await fetch(`/api/proxy/admin/orders/export-excel?${new URLSearchParams({
                ...(status !== "all" ? { status } : {}),
                ...(from ? { from } : {}),
                ...(to ? { to } : {}),
            }).toString()}`);
            if (!res.ok) throw new Error(`Export failed (${res.status})`);
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `orders-${new Date().toISOString().slice(0, 10)}.xlsx`;
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to export Excel");
        } finally {
            setExportingExcel(false);
        }
    };

    const params = useMemo(
        () => ({
            page,
            limit: PAGE_SIZE,
            search: search.trim() || undefined,
            status: status === "all" ? undefined : status,
            from: from || undefined,
            to: to || undefined,
        }),
        [page, search, status, from, to],
    );

    const { data: dashboard } = useFurnitureOrderDashboard();
    const { data, isLoading, isFetching, error } = useFurnitureOrders(params);
    const updateStatusMutation = useUpdateFurnitureOrderStatus();

    const orders = data?.data ?? [];
    const totalPages = Math.max(1, data?.meta.totalPages ?? 1);

    const openOrder = (order: FurnitureOrder) => {
        setSelectedOrder(order);
        setNextStatus(order.status);
        setStatusNote("");
    };

    const handleUpdateStatus = async () => {
        if (!selectedOrder || nextStatus === selectedOrder.status) return;
        try {
            await updateStatusMutation.mutateAsync({
                id: selectedOrder.id,
                status: nextStatus,
                note: statusNote.trim() || undefined,
            });
            setSelectedOrder((current) =>
                current ? { ...current, status: nextStatus } : current,
            );
            setStatusNote("");
        } catch {
            // mutation toast handles the error
        }
    };

    const columns: TableColumn<FurnitureOrder>[] = [
        {
            key: "code",
            header: "Order",
            render: (_, order) => (
                <div>
                    <p className="font-semibold text-slate-800">{order.code}</p>
                    <p className="text-xs text-slate-500">{formatDateTime(order.createdAt)}</p>
                </div>
            ),
        },
        {
            key: "customer",
            header: "Customer",
            render: (_, order) => (
                <div className="min-w-[180px]">
                    <p className="font-medium text-slate-800">{order.user?.name || order.shippingName || "Guest"}</p>
                    <p className="text-xs text-slate-500">{order.user?.email || order.contactEmail || order.shippingPhone}</p>
                </div>
            ),
        },
        {
            key: "items",
            header: "Items",
            align: "center",
            render: (_, order) => {
                const count = order.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
                return (
                    <span className="bg-gray-100 text-gray-700 rounded-md px-2 py-0.5 text-xs font-mono">
                        {count} {count === 1 ? "item" : "items"}
                    </span>
                );
            },
        },
        {
            key: "totalAmount",
            header: "Total",
            align: "right",
            render: (value) => <span className="font-semibold text-slate-900 tabular-nums">{formatMoney(value as number | string)}</span>,
        },
        {
            key: "paymentStatus",
            header: "Payment",
            render: (_, order) => (
                <Badge variant={paymentStatusVariant(order.paymentStatus)} size="sm" dot>
                    {order.paymentStatus || "UNPAID"}
                </Badge>
            ),
        },
        {
            key: "status",
            header: "Status",
            render: (_, order) => (
                <Badge variant={orderStatusVariant(order.status)} size="sm" dot>
                    {order.status}
                </Badge>
            ),
        },
        {
            key: "actions",
            header: "Actions",
            align: "right",
            width: "110px",
            render: (_, order) => (
                <div className="flex justify-end">
                    <Button variant="outline" size="sm" icon={Eye} onClick={() => openOrder(order)}>
                        View
                    </Button>
                </div>
            ),
        },
    ];

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Orders"
                description="Track orders, payments, and fulfillment status"
                icon={ClipboardList}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/orders" },
                    { label: "Orders" },
                ]}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex rounded-xl border border-slate-300 bg-slate-200/75 backdrop-blur-md p-1 shadow-2xs">
                            {(["orders", "returns", "analytics"] as const).map((tab) => (
                                <button
                                    key={tab}
                                    type="button"
                                    onClick={() => setActiveTab(tab)}
                                    className={cn(
                                        "relative px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors",
                                        activeTab === tab ? "text-white" : "text-slate-700 hover:text-slate-900",
                                    )}
                                >
                                    {activeTab === tab && (
                                        <motion.span
                                            layoutId="orders-page-tab"
                                            className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#3525CD] to-indigo-600 shadow-sm"
                                            transition={transition}
                                        />
                                    )}
                                    <span className="relative z-10">
                                        {tab === "orders" ? "Orders" : tab === "returns" ? "Return Requests" : "Revenue & Top Products"}
                                    </span>
                                </button>
                            ))}
                        </div>
                        <Button size="sm" variant="secondary" icon={Download} isLoading={exportingCsv} onClick={handleExportServerCsv}>
                            Export CSV
                        </Button>
                        <Button size="sm" icon={FileSpreadsheet} isLoading={exportingExcel} onClick={handleExportServerExcel}>
                            Export Excel
                        </Button>
                    </div>
                }
            />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                <GlassStatCard
                    label="Total Orders"
                    value={dashboard?.totalOrders ?? 0}
                    icon={ShoppingCart}
                    tone="indigo"
                    footer="All store orders"
                    badge="Operations"
                />
                <GlassStatCard
                    label="Paid Revenue"
                    value={formatMoney(dashboard?.totalRevenue)}
                    icon={PackageCheck}
                    tone="emerald"
                    footer="Settled payments"
                    badge="Revenue"
                />
                <GlassStatCard
                    label="Products"
                    value={dashboard?.totalProducts ?? 0}
                    icon={ShoppingCart}
                    tone="amber"
                    footer="Catalog inventory"
                    badge="SKUs"
                />
                <GlassStatCard
                    label="Customers"
                    value={dashboard?.totalUsers ?? 0}
                    icon={Users}
                    tone="sky"
                    footer="Registered buyers"
                    badge="Accounts"
                />
            </div>

            {activeTab === "returns" ? (
                <Card>
                    <CardBody className="space-y-4">
                        <div className="flex items-center gap-2">
                            <RotateCcw className="w-4 h-4 text-indigo-600" />
                            <h2 className="text-base font-semibold text-slate-800">Order Return Requests</h2>
                        </div>
                        {returnRequestsQuery.isLoading ? (
                            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {(returnRequestsQuery.data?.data ?? returnRequestsQuery.data?.items ?? []).map((req) => (
                                    <div key={req.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                                        <div>
                                            <p className="font-semibold text-slate-800">
                                                Return #{req.id} · Order #{req.orderId}
                                            </p>
                                            <p className="text-xs text-slate-600">{req.reason}</p>
                                            <p className="text-xs text-slate-400">{formatDateTime(req.createdAt)}</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Badge variant={req.status === "APPROVED" ? "success" : req.status === "REJECTED" ? "danger" : "warning"}>
                                                {req.status}
                                            </Badge>
                                            {req.status === "PENDING" && (
                                                <>
                                                    <Button
                                                        size="sm"
                                                        variant="secondary"
                                                        onClick={() => {
                                                            setPendingReturnAction({ id: req.id, status: "APPROVED" });
                                                            setReturnAdminNote("");
                                                        }}
                                                    >
                                                        Approve
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="danger"
                                                        onClick={() => {
                                                            setPendingReturnAction({ id: req.id, status: "REJECTED" });
                                                            setReturnAdminNote("");
                                                        }}
                                                    >
                                                        Reject
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                ))}
                                {(returnRequestsQuery.data?.data ?? returnRequestsQuery.data?.items ?? []).length === 0 && (
                                    <p className="py-8 text-center text-sm text-slate-400">No return requests found.</p>
                                )}
                            </div>
                        )}
                    </CardBody>
                </Card>
            ) : activeTab === "analytics" ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card>
                        <CardBody className="space-y-4">
                            <h2 className="text-base font-semibold text-slate-800">Revenue Report</h2>
                            {revenueQuery.isLoading ? (
                                <div className="flex h-64 items-center justify-center">
                                    <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                                </div>
                            ) : (() => {
                                const raw = revenueQuery.data as unknown;
                                const list: Array<Record<string, unknown>> = Array.isArray(raw)
                                    ? raw
                                    : raw && typeof raw === "object" && "data" in raw && Array.isArray((raw as { data: unknown[] }).data)
                                      ? (raw as { data: Array<Record<string, unknown>> }).data
                                      : raw && typeof raw === "object" && "items" in raw && Array.isArray((raw as { items: unknown[] }).items)
                                        ? (raw as { items: Array<Record<string, unknown>> }).items
                                        : [];
                                const chartPoints = list.map((item) => ({
                                    date: String(item.date ?? item.period ?? item.label ?? ""),
                                    revenue: Number(item.revenue ?? item.totalRevenue ?? item.total ?? 0),
                                }));
                                if (chartPoints.length === 0) {
                                    return (
                                        <p className="py-12 text-center text-sm text-slate-400">
                                            No revenue data available for this period.
                                        </p>
                                    );
                                }
                                return (
                                    <div className="h-72 w-full tabular-nums">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <AreaChart data={chartPoints}>
                                                <defs>
                                                    <linearGradient id="furnitureRevenueFill" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="5%" stopColor="#3525CD" stopOpacity={0.25} />
                                                        <stop offset="95%" stopColor="#3525CD" stopOpacity={0} />
                                                    </linearGradient>
                                                </defs>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748b" }} />
                                                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                                                <ChartTooltip />
                                                <Area
                                                    type="monotone"
                                                    dataKey="revenue"
                                                    name="Revenue"
                                                    stroke="#3525CD"
                                                    strokeWidth={2}
                                                    fill="url(#furnitureRevenueFill)"
                                                />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </div>
                                );
                            })()}
                        </CardBody>
                    </Card>
                    <Card>
                        <CardBody className="space-y-4">
                            <h2 className="text-base font-semibold text-slate-800">Top Selling Products</h2>
                            {topProductsQuery.isLoading ? (
                                <div className="flex h-64 items-center justify-center">
                                    <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                                </div>
                            ) : (() => {
                                const raw = topProductsQuery.data as unknown;
                                const list: Array<Record<string, unknown>> = Array.isArray(raw)
                                    ? raw
                                    : raw && typeof raw === "object" && "data" in raw && Array.isArray((raw as { data: unknown[] }).data)
                                      ? (raw as { data: Array<Record<string, unknown>> }).data
                                      : raw && typeof raw === "object" && "items" in raw && Array.isArray((raw as { items: unknown[] }).items)
                                        ? (raw as { items: Array<Record<string, unknown>> }).items
                                        : [];
                                if (list.length === 0) {
                                    return (
                                        <p className="py-12 text-center text-sm text-slate-400">
                                            No top selling products data yet.
                                        </p>
                                    );
                                }
                                return (
                                    <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                                        {list.map((prod, idx) => {
                                            const name = String(
                                                prod.name ??
                                                    (prod.product as { name?: string } | undefined)?.name ??
                                                    `Product #${prod.productId ?? idx + 1}`,
                                            );
                                            const sold = Number(prod.totalQuantity ?? prod.quantity ?? prod.sold ?? 0);
                                            const rev = Number(prod.totalRevenue ?? prod.revenue ?? 0);
                                            return (
                                                <div key={idx} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <span className="w-6 text-xs font-bold text-slate-400 tabular-nums">
                                                            #{idx + 1}
                                                        </span>
                                                        <span className="font-semibold text-slate-800 truncate">{name}</span>
                                                    </div>
                                                    <div className="flex items-center gap-3 shrink-0 text-xs tabular-nums">
                                                        <Badge variant="info" size="sm">
                                                            {sold} sold
                                                        </Badge>
                                                        {rev > 0 && (
                                                            <span className="font-bold text-slate-700">
                                                                {formatMoney(rev)}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                );
                            })()}
                        </CardBody>
                    </Card>
                </div>
            ) : (
            <DataTableCard>
                <DataTableToolbar>
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex-1 min-w-[220px]">
                            <Input
                                placeholder="Search code, name, phone..."
                                value={search}
                                onChange={(event) => {
                                    setSearch(event.target.value);
                                    setPage(1);
                                }}
                                leftIcon={Search}
                                fullWidth
                            />
                        </div>
                        <div className="w-auto">
                            <Select
                                value={status}
                                onChange={(value) => {
                                    setStatus(value as FurnitureOrderStatus | "all");
                                    setPage(1);
                                }}
                                options={statusOptions.map((option) => ({ value: option.value, label: option.label }))}
                                fullWidth
                            />
                        </div>
                        <DateRangeCluster
                            from={from}
                            to={to}
                            onFromChange={(val) => {
                                setFrom(val);
                                setPage(1);
                            }}
                            onToChange={(val) => {
                                setTo(val);
                                setPage(1);
                            }}
                        />
                        {(search || status !== "all" || from || to) && (
                            <Button
                                variant="ghost"
                                size="sm"
                                icon={RotateCcw}
                                onClick={() => {
                                    setSearch("");
                                    setStatus("all");
                                    setFrom("");
                                    setTo("");
                                    setPage(1);
                                }}
                            >
                                Reset
                            </Button>
                        )}
                    </div>
                </DataTableToolbar>

                {error ? (
                    <div className="m-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                        Failed to load orders: {error instanceof Error ? error.message : "Unknown error"}
                    </div>
                ) : (
                    <>
                        <Table
                            columns={columns}
                            data={orders}
                            keyExtractor={(order) => order.id}
                            loading={isLoading}
                            emptyMessage="No orders found"
                            striped
                        />
                        <DataTableFooter className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex-1 min-w-0">
                                <Pagination
                                    currentPage={page}
                                    totalPages={totalPages}
                                    onPageChange={setPage}
                                    totalItems={data?.meta.total}
                                    itemsPerPage={PAGE_SIZE}
                                />
                            </div>
                            {isFetching && !isLoading && (
                                <span className="text-xs font-medium text-slate-500">Refreshing...</span>
                            )}
                        </DataTableFooter>
                    </>
                )}
            </DataTableCard>
            )}

            <Drawer
                isOpen={Boolean(selectedOrder)}
                onClose={() => setSelectedOrder(null)}
                title={selectedOrder ? `Order ${selectedOrder.code}` : "Order"}
                subtitle={selectedOrder ? formatDateTime(selectedOrder.createdAt) : undefined}
                badge={
                    selectedOrder ? (
                        <Badge variant={orderStatusVariant(selectedOrder.status)} size="sm" dot>
                            {selectedOrder.status}
                        </Badge>
                    ) : undefined
                }
                footer={
                    <div className="flex flex-wrap justify-between gap-3 w-full">
                        <div>
                            {selectedOrder?.paymentMethod === "COD" && selectedOrder?.paymentStatus !== "PAID" && (
                                <Button
                                    variant="secondary"
                                    isLoading={confirmCodMutation.isPending}
                                    onClick={() => selectedOrder && confirmCodMutation.mutate(selectedOrder.id)}
                                >
                                    Confirm COD Paid
                                </Button>
                            )}
                        </div>
                        <div className="flex gap-2">
                            <Button variant="outline" onClick={() => setSelectedOrder(null)}>Close</Button>
                            <Button onClick={handleUpdateStatus} isLoading={updateStatusMutation.isPending} disabled={!selectedOrder || nextStatus === selectedOrder.status}>
                                Update Status
                            </Button>
                        </div>
                    </div>
                }
            >
                {selectedOrder && (
                    <div className="space-y-5">
                        {/* Order Status Stepper */}
                        {(() => {
                            const isTerminated = selectedOrder.status === "CANCELLED" || selectedOrder.status === "REFUNDED";
                            const currentIdx = ORDER_FLOW_STEPS.indexOf(selectedOrder.status);
                            return (
                                <div className="rounded-xl border border-slate-300 bg-slate-50 p-3.5">
                                    {isTerminated ? (
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-semibold text-slate-600">Order Status</span>
                                            <Badge variant="danger" dot>{selectedOrder.status}</Badge>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-5 gap-2">
                                            {ORDER_FLOW_STEPS.map((step, idx) => {
                                                const isCompleted = idx < currentIdx;
                                                const isCurrent = idx === currentIdx;
                                                return (
                                                    <div key={step} className="flex flex-col items-center text-center gap-1.5">
                                                        <div className="flex items-center w-full">
                                                            <div
                                                                className={cn(
                                                                    "h-1.5 flex-1 rounded-full",
                                                                    idx === 0 ? "opacity-0" : idx <= currentIdx ? "bg-[#3525CD]" : "bg-slate-200",
                                                                )}
                                                            />
                                                            <div
                                                                className={cn(
                                                                    "h-6 w-6 shrink-0 rounded-full flex items-center justify-center text-[10px] font-bold",
                                                                    isCurrent
                                                                        ? "bg-[#3525CD] text-white ring-4 ring-[#3525CD]/15"
                                                                        : isCompleted
                                                                          ? "bg-emerald-600 text-white"
                                                                          : "bg-slate-200 text-slate-500",
                                                                )}
                                                            >
                                                                {isCompleted ? <Check size={12} /> : idx + 1}
                                                            </div>
                                                            <div
                                                                className={cn(
                                                                    "h-1.5 flex-1 rounded-full",
                                                                    idx === ORDER_FLOW_STEPS.length - 1 ? "opacity-0" : idx < currentIdx ? "bg-[#3525CD]" : "bg-slate-200",
                                                                )}
                                                            />
                                                        </div>
                                                        <span
                                                            className={cn(
                                                                "text-[10px] font-bold leading-tight",
                                                                isCurrent ? "text-[#3525CD]" : isCompleted ? "text-slate-700" : "text-slate-400",
                                                            )}
                                                        >
                                                            {step}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        })()}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="min-w-0 rounded-xl border border-violet-300 bg-violet-50/70 p-3.5">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-violet-800">Customer</p>
                                <p className="mt-1 font-semibold text-sm text-slate-900 min-w-0 break-words">{selectedOrder.user?.name || selectedOrder.shippingName}</p>
                                <p className="text-xs text-slate-600 min-w-0 break-all">{selectedOrder.user?.email || selectedOrder.contactEmail}</p>
                            </div>
                            <div className="min-w-0 rounded-xl border border-amber-300 bg-amber-50/70 p-3.5">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">Shipping Address</p>
                                <p className="mt-1 font-semibold text-sm text-slate-900 min-w-0 break-words">{selectedOrder.shippingPhone}</p>
                                <p className="text-xs text-slate-600 min-w-0 break-words">{selectedOrder.shippingAddress}{selectedOrder.shippingCity ? `, ${selectedOrder.shippingCity}` : ""}</p>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-x-8 gap-y-3 rounded-xl border border-sky-300 bg-sky-50/70 p-4">
                            <div className="min-w-0">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-800">Total</p>
                                <p className="mt-1 font-bold text-slate-900 tabular-nums break-words">{formatMoney(selectedOrder.totalAmount)}</p>
                            </div>
                            <div className="min-w-0">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-800">Shipping</p>
                                <p className="mt-1 font-bold text-slate-900 tabular-nums break-words">{formatMoney(selectedOrder.shippingFee)}</p>
                            </div>
                            <div className="min-w-0">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-800">Payment</p>
                                <div className="mt-1">
                                    <Badge variant={paymentStatusVariant(selectedOrder.paymentStatus)} size="sm">
                                        {selectedOrder.paymentStatus || "UNPAID"}
                                    </Badge>
                                </div>
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-800">Method</p>
                                <p className="mt-1 font-semibold text-sm text-slate-900 min-w-0 break-words">
                                    {selectedOrder.paymentMethod ? selectedOrder.paymentMethod.replace(/_/g, " ") : "—"}
                                </p>
                            </div>
                        </div>

                        <div>
                            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">Order Items</p>
                            <div className="overflow-hidden rounded-xl border border-slate-300 bg-white divide-y divide-slate-200">
                                {(selectedOrder.items ?? []).map((item) => {
                                    const itemImg = (item as { image?: string; product?: { images?: Array<{ url?: string }> } }).image
                                        || (item as { product?: { images?: Array<{ url?: string }> } }).product?.images?.[0]?.url;
                                    return (
                                        <div key={item.id} className="flex items-start sm:items-center justify-between gap-3 px-3.5 py-2.5 text-sm min-w-0">
                                            <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
                                                {itemImg && (
                                                    // eslint-disable-next-line @next/next/no-img-element
                                                    <img src={itemImg} alt={item.name} className="h-9 w-9 rounded-lg object-cover border border-slate-300 shrink-0" />
                                                )}
                                                <span className="font-medium text-slate-800 min-w-0 break-words">{item.name}</span>
                                            </div>
                                            <span className="text-xs font-semibold text-slate-700 tabular-nums shrink-0">{item.quantity} × {formatMoney(item.price)}</span>
                                        </div>
                                    );
                                })}
                                {!(selectedOrder.items ?? []).length && <p className="px-3.5 py-4 text-sm text-slate-400">No item details</p>}
                            </div>
                        </div>

                        <div className="rounded-xl border border-indigo-300 bg-indigo-50/60 p-4 space-y-3">
                            <p className="text-xs font-bold uppercase tracking-wider text-indigo-900">Update Fulfillment Status</p>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <Select label="Next Status" value={nextStatus} onChange={(value) => setNextStatus(value as FurnitureOrderStatus)} options={nextStatusOptions.map((value) => ({ value, label: value }))} fullWidth />
                                <Input label="Internal Note" placeholder="Optional note..." value={statusNote} onChange={(event) => setStatusNote(event.target.value)} fullWidth />
                            </div>
                        </div>

                        {(selectedOrder.statusHistory ?? []).length > 0 && (
                            <div>
                                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Status History</p>
                                <div className="space-y-2">
                                    {selectedOrder.statusHistory?.slice(0, 5).map((entry) => (
                                        <div key={entry.id} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs min-w-0">
                                            <span className="font-semibold text-slate-700 min-w-0 break-words">{entry.status}</span>
                                            <span className="text-slate-500 tabular-nums shrink-0">{formatDateTime(entry.createdAt)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </Drawer>

            <Modal
                isOpen={Boolean(pendingReturnAction)}
                onClose={() => setPendingReturnAction(null)}
                title={
                    pendingReturnAction?.status === "APPROVED"
                        ? `Approve Return #${pendingReturnAction.id}`
                        : `Reject Return #${pendingReturnAction?.id ?? ""}`
                }
                size="sm"
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={() => setPendingReturnAction(null)}>
                            Cancel
                        </Button>
                        <Button
                            variant={pendingReturnAction?.status === "REJECTED" ? "danger" : "primary"}
                            isLoading={updateReturnMutation.isPending}
                            onClick={async () => {
                                if (!pendingReturnAction) return;
                                await updateReturnMutation.mutateAsync({
                                    id: pendingReturnAction.id,
                                    status: pendingReturnAction.status,
                                    adminNote: returnAdminNote.trim() || undefined,
                                });
                                setPendingReturnAction(null);
                                setReturnAdminNote("");
                            }}
                        >
                            Confirm {pendingReturnAction?.status === "APPROVED" ? "Approve" : "Reject"}
                        </Button>
                    </div>
                }
            >
                <div className="space-y-3">
                    <Input
                        label="Admin Note (optional)"
                        placeholder="Add a note for this decision..."
                        value={returnAdminNote}
                        onChange={(e) => setReturnAdminNote(e.target.value)}
                        fullWidth
                    />
                </div>
            </Modal>
        </PageWrapper>
    );
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
    AlertTriangle,
    ArrowRight,
    CreditCard,
    DollarSign,
    LayoutDashboard,
    Package,
    Plus,
    RotateCcw,
    ShoppingBag,
    ShoppingCart,
    TrendingUp,
    Users,
} from "lucide-react";
import {
    Area,
    AreaChart,
    CartesianGrid,
    Legend,
    ResponsiveContainer,
    Tooltip as ChartTooltip,
    XAxis,
    YAxis,
} from "recharts";

import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import {
    Badge,
    Button,
    Card,
    CardBody,
    Skeleton,
    Table,
    type TableColumn,
} from "@/components/ui";
import { projectQueryKey } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { transition } from "@/motion/transitions";
import { containerVariants, fadeInUp } from "@/motion/variants";
import { furnitureApi } from "../api";
import {
    formatDateTime,
    formatMoney,
    orderStatusVariant,
    paymentStatusVariant,
} from "../format";
import {
    useFurnitureOrderDashboard,
    useFurnitureOrders,
    useFurnitureProducts,
} from "../hooks";
import type { FurnitureOrder } from "../types";

type RangeKey = "7D" | "30D" | "12M";

const RANGE_OPTIONS: Array<{ key: RangeKey; label: string; groupBy: "day" | "month"; days?: number; months?: number }> = [
    { key: "7D", label: "7D", groupBy: "day", days: 7 },
    { key: "30D", label: "30D", groupBy: "day", days: 30 },
    { key: "12M", label: "12M", groupBy: "month", months: 12 },
];

const STATUS_META: Array<{ key: string; label: string; color: string; dot: string }> = [
    { key: "PENDING", label: "Pending", color: "bg-amber-400", dot: "bg-amber-500" },
    { key: "CONFIRMED", label: "Confirmed", color: "bg-sky-500", dot: "bg-sky-500" },
    { key: "PROCESSING", label: "Processing", color: "bg-[#3525CD]", dot: "bg-[#3525CD]" },
    { key: "SHIPPING", label: "Shipping", color: "bg-indigo-400", dot: "bg-indigo-500" },
    { key: "DELIVERED", label: "Delivered", color: "bg-emerald-500", dot: "bg-emerald-500" },
    { key: "CANCELLED", label: "Cancelled", color: "bg-rose-500", dot: "bg-rose-500" },
];

function formatIsoDate(date: Date): string {
    return date.toISOString().slice(0, 10);
}

function formatMethod(method?: string | null): string {
    if (!method) return "—";
    const upper = method.toUpperCase();
    if (upper === "COD") return "COD";
    if (upper === "SEPAY_BANK_TRANSFER") return "SePay Bank Transfer";
    return method.replace(/_/g, " ");
}

function getRangeParams(range: RangeKey): { from: string; to: string; groupBy: "day" | "month" } {
    const now = new Date();
    const start = new Date(now);
    const opt = RANGE_OPTIONS.find((item) => item.key === range) ?? RANGE_OPTIONS[1];
    if (opt.months) {
        start.setMonth(start.getMonth() - opt.months);
    } else {
        start.setDate(start.getDate() - (opt.days ?? 30));
    }
    return {
        from: formatIsoDate(start),
        to: formatIsoDate(now),
        groupBy: opt.groupBy,
    };
}

function extractArray(raw: unknown): Array<Record<string, unknown>> {
    if (Array.isArray(raw)) {
        return raw as Array<Record<string, unknown>>;
    }
    if (raw && typeof raw === "object") {
        const obj = raw as { data?: unknown; items?: unknown };
        if (Array.isArray(obj.data)) return obj.data as Array<Record<string, unknown>>;
        if (Array.isArray(obj.items)) return obj.items as Array<Record<string, unknown>>;
    }
    return [];
}

function extractCount(raw: unknown): number {
    if (Array.isArray(raw)) return raw.length;
    if (raw && typeof raw === "object") {
        const obj = raw as {
            meta?: { total?: number };
            total?: number;
            data?: unknown[];
            items?: unknown[];
        };
        if (typeof obj.meta?.total === "number") return obj.meta.total;
        if (typeof obj.total === "number") return obj.total;
        if (Array.isArray(obj.data)) return obj.data.length;
        if (Array.isArray(obj.items)) return obj.items.length;
    }
    return 0;
}

export default function FurnitureDashboardPage() {
    const [range, setRange] = useState<RangeKey>("30D");
    const rangeParams = useMemo(() => getRangeParams(range), [range]);

    const dashboardQuery = useFurnitureOrderDashboard();

    const returnsQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "dashboard", "pending-returns"]),
        queryFn: async () => (await furnitureApi.orders.returnRequests({ page: 1, limit: 5, status: "PENDING" })).data,
        retry: 1,
    });

    const unmatchedPaymentsQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "dashboard", "unmatched-payments"]),
        queryFn: async () => (await furnitureApi.payments.unmatched({ page: 1, limit: 5 })).data,
        retry: 1,
    });

    const activeProductsQuery = useFurnitureProducts({ page: 1, limit: 20, isActive: true });

    const revenueQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "dashboard", "revenue", rangeParams]),
        queryFn: async () => (await furnitureApi.orders.revenueReport(rangeParams)).data,
        retry: 1,
    });

    const topProductsQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "dashboard", "top-products"]),
        queryFn: async () => (await furnitureApi.orders.topProductsReport({ limit: 5 })).data,
        retry: 1,
    });

    const ordersSampleQuery = useFurnitureOrders({ page: 1, limit: 50 });

    const pendingReturnsCount = useMemo(
        () => (returnsQuery.isError ? 0 : extractCount(returnsQuery.data)),
        [returnsQuery.data, returnsQuery.isError],
    );

    const unmatchedPaymentsCount = useMemo(
        () => (unmatchedPaymentsQuery.isError ? 0 : extractCount(unmatchedPaymentsQuery.data)),
        [unmatchedPaymentsQuery.data, unmatchedPaymentsQuery.isError],
    );

    const lowStockProducts = useMemo(() => {
        const items = activeProductsQuery.data?.data ?? [];
        return items.filter((product) => Number(product.stock ?? 0) <= 5);
    }, [activeProductsQuery.data]);

    const allSampleOrders = useMemo(
        () => ordersSampleQuery.data?.data ?? [],
        [ordersSampleQuery.data],
    );

    const recentOrders = useMemo(() => allSampleOrders.slice(0, 6), [allSampleOrders]);

    const dashboardData = dashboardQuery.data;

    const statusBreakdown = useMemo(() => {
        const dashboardRaw = dashboardData as (typeof dashboardData & {
            ordersByStatus?: Record<string, number>;
        }) | undefined;
        const counts: Record<string, number> = {};

        if (dashboardRaw?.ordersByStatus && typeof dashboardRaw.ordersByStatus === "object") {
            for (const [k, v] of Object.entries(dashboardRaw.ordersByStatus)) {
                counts[k.toUpperCase()] = Number(v ?? 0);
            }
        } else {
            for (const order of allSampleOrders) {
                const key = String(order.status ?? "PENDING").toUpperCase();
                counts[key] = (counts[key] ?? 0) + 1;
            }
        }

        const total = STATUS_META.reduce((acc, s) => acc + (counts[s.key] ?? 0), 0);
        return {
            total,
            pendingCount: counts.PENDING ?? 0,
            items: STATUS_META.map((s) => {
                const count = counts[s.key] ?? 0;
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                return { ...s, count, pct };
            }),
        };
    }, [dashboardData, allSampleOrders]);

    const paymentMix = useMemo(() => {
        let cod = 0;
        let sepay = 0;
        let other = 0;
        for (const order of allSampleOrders) {
            const method = String(order.paymentMethod ?? "").toUpperCase();
            if (method === "COD") cod += 1;
            else if (method.includes("SEPAY") || method.includes("BANK")) sepay += 1;
            else other += 1;
        }
        const total = cod + sepay + other;
        return {
            total,
            cod,
            sepay,
            other,
            codPct: total > 0 ? Math.round((cod / total) * 100) : 0,
            sepayPct: total > 0 ? Math.round((sepay / total) * 100) : 0,
        };
    }, [allSampleOrders]);

    const revenueChartData = useMemo(() => {
        const list = extractArray(revenueQuery.data);
        return list.map((item) => ({
            date: String(item.date ?? item.period ?? item.label ?? ""),
            revenue: Number(item.revenue ?? item.totalRevenue ?? item.total ?? 0),
        }));
    }, [revenueQuery.data]);

    const topProducts = useMemo(() => {
        const list = extractArray(topProductsQuery.data);
        return list.slice(0, 5).map((item, idx) => {
            const nested = item.product as
                | { id?: number | string; name?: string; thumbnail?: string; image?: string; images?: Array<{ url?: string }> }
                | undefined;
            const id = item.productId ?? nested?.id ?? item.id;
            const name = String(item.name ?? nested?.name ?? `Product #${id ?? idx + 1}`);
            const sold = Number(item.totalQuantity ?? item.quantity ?? item.sold ?? item.totalSold ?? 0);
            const revenue = Number(item.revenue ?? item.totalRevenue ?? item.total ?? 0);
            const thumbnail =
                (typeof item.thumbnail === "string" && item.thumbnail) ||
                (typeof item.image === "string" && item.image) ||
                nested?.thumbnail ||
                nested?.image ||
                nested?.images?.[0]?.url ||
                null;
            return { id, name, sold, revenue, thumbnail };
        });
    }, [topProductsQuery.data]);

    const totalRevenueNum = Number(dashboardQuery.data?.totalRevenue ?? 0);
    const totalOrdersNum = Number(dashboardQuery.data?.totalOrders ?? 0);
    const aovFormatted = totalOrdersNum > 0 ? formatMoney(totalRevenueNum / totalOrdersNum) : "—";

    const kpiCards = [
        {
            label: "Paid Revenue",
            value: formatMoney(totalRevenueNum),
            icon: DollarSign,
            accent: "bg-[#7E3000]/10 text-[#7E3000]",
            hint: `AOV: ${aovFormatted}`,
        },
        {
            label: "Total Orders",
            value: String(totalOrdersNum),
            icon: ShoppingCart,
            accent: "bg-[#3525CD]/10 text-[#3525CD]",
            hint: `${statusBreakdown.pendingCount} pending fulfillment`,
        },
        {
            label: "Active Products",
            value: String(dashboardQuery.data?.totalProducts ?? 0),
            icon: Package,
            accent: "bg-emerald-50 text-emerald-700",
            hint: `${lowStockProducts.length} low stock (≤ 5)`,
        },
        {
            label: "Total Customers",
            value: String(dashboardQuery.data?.totalUsers ?? 0),
            icon: Users,
            accent: "bg-amber-50 text-amber-700",
            hint: "Registered store accounts",
        },
    ];

    const orderColumns: TableColumn<FurnitureOrder>[] = [
        {
            key: "code",
            header: "Order",
            render: (_value, order) => (
                <div className="min-w-0">
                    <span className="font-semibold text-slate-900 break-words">{order.code}</span>
                    <p className="text-xs text-slate-400 tabular-nums">{formatDateTime(order.createdAt)}</p>
                </div>
            ),
        },
        {
            key: "customer",
            header: "Customer",
            render: (_value, order) => (
                <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 break-words">
                        {order.user?.name || order.shippingName || "Guest"}
                    </p>
                    <p className="text-xs text-slate-500 break-all">
                        {order.user?.email || order.contactEmail || "—"}
                    </p>
                </div>
            ),
        },
        {
            key: "paymentMethod",
            header: "Method",
            render: (_value, order) => (
                <span className="text-xs font-medium text-slate-700 min-w-0 break-words">
                    {formatMethod(order.paymentMethod)}
                </span>
            ),
        },
        {
            key: "paymentStatus",
            header: "Payment",
            render: (_value, order) => (
                <Badge variant={paymentStatusVariant(order.paymentStatus)} size="sm">
                    {order.paymentStatus || "UNPAID"}
                </Badge>
            ),
        },
        {
            key: "status",
            header: "Status",
            render: (_value, order) => (
                <Badge variant={orderStatusVariant(order.status)} size="sm" dot>
                    {order.status}
                </Badge>
            ),
        },
        {
            key: "totalAmount",
            header: "Total",
            align: "right",
            render: (_value, order) => (
                <span className="font-semibold text-slate-900 tabular-nums">
                    {formatMoney(order.totalAmount)}
                </span>
            ),
        },
    ];

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Commerce Overview"
                description="Real-time store revenue, fulfillment breakdown, inventory alerts, and top-selling furniture"
                icon={LayoutDashboard}
                actions={
                    <div className="flex flex-wrap items-center gap-2.5">
                        <Link href="/admin/orders">
                            <Button variant="outline" icon={ShoppingBag}>
                                View Orders
                            </Button>
                        </Link>
                        <Link href="/admin/products/create">
                            <Button icon={Plus}>Add Product</Button>
                        </Link>
                    </div>
                }
            />

            {/* KPI Cards */}
            <motion.div
                variants={containerVariants}
                initial="initial"
                animate="animate"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
                {kpiCards.map((kpi) => {
                    const Icon = kpi.icon;
                    return (
                        <motion.div key={kpi.label} variants={fadeInUp}>
                            <Card className="h-full">
                                <CardBody className="flex items-start justify-between gap-3">
                                    <div className="min-w-0 flex-1 space-y-1">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                            {kpi.label}
                                        </p>
                                        {dashboardQuery.isLoading ? (
                                            <Skeleton className="h-7 w-28 mt-1" />
                                        ) : (
                                            <p className="text-2xl font-bold text-slate-900 tabular-nums break-words">
                                                {kpi.value}
                                            </p>
                                        )}
                                        <p className="text-xs text-slate-500 tabular-nums break-words">{kpi.hint}</p>
                                    </div>
                                    <div
                                        className={cn(
                                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                                            kpi.accent,
                                        )}
                                    >
                                        <Icon size={20} />
                                    </div>
                                </CardBody>
                            </Card>
                        </motion.div>
                    );
                })}
            </motion.div>

            {/* Operational Alerts Strip */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Link href="/admin/orders" className="block group">
                    <Card className="h-full transition-colors group-hover:border-[#7E3000]/40">
                        <CardBody className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                                    <RotateCcw size={18} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold text-slate-800 break-words">
                                        Pending Return Requests
                                    </p>
                                    <p className="text-xs text-slate-500 break-words">
                                        {returnsQuery.isError
                                            ? "Return feed unavailable"
                                            : "Awaiting admin review"}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                {returnsQuery.isLoading ? (
                                    <Skeleton className="h-6 w-10 rounded-full" />
                                ) : (
                                    <Badge variant={pendingReturnsCount > 0 ? "warning" : "default"} size="sm">
                                        {pendingReturnsCount}
                                    </Badge>
                                )}
                                <ArrowRight size={16} className="text-slate-400 group-hover:text-slate-700 transition-colors" />
                            </div>
                        </CardBody>
                    </Card>
                </Link>

                <Link href="/admin/payments" className="block group">
                    <Card className="h-full transition-colors group-hover:border-[#3525CD]/40">
                        <CardBody className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                                    <CreditCard size={18} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold text-slate-800 break-words">
                                        Unmatched SePay Transfers
                                    </p>
                                    <p className="text-xs text-slate-500 break-words">
                                        {unmatchedPaymentsQuery.isError
                                            ? "Payment feed unavailable"
                                            : "Transactions needing reconciliation"}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                {unmatchedPaymentsQuery.isLoading ? (
                                    <Skeleton className="h-6 w-10 rounded-full" />
                                ) : (
                                    <Badge variant={unmatchedPaymentsCount > 0 ? "danger" : "default"} size="sm">
                                        {unmatchedPaymentsCount}
                                    </Badge>
                                )}
                                <ArrowRight size={16} className="text-slate-400 group-hover:text-slate-700 transition-colors" />
                            </div>
                        </CardBody>
                    </Card>
                </Link>

                <Link href="/admin/products" className="block group">
                    <Card className="h-full transition-colors group-hover:border-[#7E3000]/40">
                        <CardBody className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7E3000]/10 text-[#7E3000]">
                                    <AlertTriangle size={18} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold text-slate-800 break-words">
                                        Low Stock Inventory
                                    </p>
                                    <p className="text-xs text-slate-500 break-words">
                                        Active items with stock ≤ 5
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                {activeProductsQuery.isLoading ? (
                                    <Skeleton className="h-6 w-10 rounded-full" />
                                ) : (
                                    <Badge variant={lowStockProducts.length > 0 ? "warning" : "success"} size="sm">
                                        {lowStockProducts.length}
                                    </Badge>
                                )}
                                <ArrowRight size={16} className="text-slate-400 group-hover:text-slate-700 transition-colors" />
                            </div>
                        </CardBody>
                    </Card>
                </Link>
            </div>

            {/* Order Status Breakdown & Payment Mix */}
            <Card>
                <CardBody className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:divide-x lg:divide-slate-100">
                    <div className="lg:col-span-2 min-w-0 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="text-sm font-bold text-slate-900">Order Status Breakdown</h2>
                            <span className="text-xs text-slate-500 tabular-nums">
                                {statusBreakdown.total} orders sampled
                            </span>
                        </div>
                        {ordersSampleQuery.isLoading && dashboardQuery.isLoading ? (
                            <Skeleton className="h-8 w-full rounded-xl" />
                        ) : (
                            <>
                                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                                    {statusBreakdown.items.map((item) =>
                                        item.count > 0 ? (
                                            <div
                                                key={item.key}
                                                style={{ width: `${Math.max(item.pct, 3)}%` }}
                                                className={cn("h-full transition-all", item.color)}
                                                title={`${item.label}: ${item.count} (${item.pct}%)`}
                                            />
                                        ) : null,
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-x-5 gap-y-2">
                                    {statusBreakdown.items.map((item) => (
                                        <div key={item.key} className="flex items-center gap-1.5 text-xs">
                                            <span className={cn("h-2 w-2 rounded-full shrink-0", item.dot)} />
                                            <span className="text-slate-600">{item.label}</span>
                                            <span className="font-bold text-slate-900 tabular-nums">{item.count}</span>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>

                    <div className="lg:pl-6 min-w-0 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="text-sm font-bold text-slate-900">Payment Mix</h2>
                            <span className="text-xs text-slate-500 tabular-nums">
                                {paymentMix.total} orders
                            </span>
                        </div>
                        {ordersSampleQuery.isLoading ? (
                            <Skeleton className="h-8 w-full rounded-xl" />
                        ) : (
                            <>
                                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                                    {paymentMix.cod > 0 && (
                                        <div
                                            style={{ width: `${Math.max(paymentMix.codPct, 4)}%` }}
                                            className="h-full bg-[#7E3000]"
                                            title={`COD: ${paymentMix.cod} (${paymentMix.codPct}%)`}
                                        />
                                    )}
                                    {paymentMix.sepay > 0 && (
                                        <div
                                            style={{ width: `${Math.max(paymentMix.sepayPct, 4)}%` }}
                                            className="h-full bg-[#3525CD]"
                                            title={`SePay Bank Transfer: ${paymentMix.sepay} (${paymentMix.sepayPct}%)`}
                                        />
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <div className="flex items-center gap-1.5">
                                        <span className="h-2 w-2 rounded-full bg-[#7E3000] shrink-0" />
                                        <span className="text-slate-600">COD</span>
                                        <span className="font-bold text-slate-900 tabular-nums">
                                            {paymentMix.cod} ({paymentMix.codPct}%)
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <span className="h-2 w-2 rounded-full bg-[#3525CD] shrink-0" />
                                        <span className="text-slate-600">SePay Bank Transfer</span>
                                        <span className="font-bold text-slate-900 tabular-nums">
                                            {paymentMix.sepay} ({paymentMix.sepayPct}%)
                                        </span>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </CardBody>
            </Card>

            {/* Revenue Chart (2/3) & Top Selling Products (1/3) */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-2 min-w-0">
                    <CardBody className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="min-w-0">
                                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                                    <TrendingUp size={18} className="text-[#3525CD]" />
                                    Revenue Trend
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Store revenue grouped by {rangeParams.groupBy}
                                </p>
                            </div>
                            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                                {RANGE_OPTIONS.map((opt) => {
                                    const active = range === opt.key;
                                    return (
                                        <button
                                            key={opt.key}
                                            type="button"
                                            onClick={() => setRange(opt.key)}
                                            className={cn(
                                                "relative px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors",
                                                active ? "text-[#3525CD]" : "text-slate-600 hover:text-slate-900",
                                            )}
                                        >
                                            {active && (
                                                <motion.span
                                                    layoutId="furnitureRevenueRange"
                                                    transition={transition}
                                                    className="absolute inset-0 rounded-lg bg-white shadow-xs"
                                                />
                                            )}
                                            <span className="relative z-10">{opt.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {revenueQuery.isLoading ? (
                            <Skeleton className="h-72 w-full rounded-xl" />
                        ) : revenueQuery.isError ? (
                            <div className="flex h-72 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-center px-4">
                                <p className="text-sm font-medium text-slate-600">Unable to load revenue trend</p>
                                <p className="text-xs text-slate-400 mt-1">Please try refreshing or check order report permissions.</p>
                            </div>
                        ) : revenueChartData.length === 0 ? (
                            <div className="flex h-72 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-center px-4">
                                <p className="text-sm font-medium text-slate-600">No revenue data for this period</p>
                                <p className="text-xs text-slate-400 mt-1">Completed orders will appear on this chart.</p>
                            </div>
                        ) : (
                            <div className="h-72 w-full tabular-nums">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={revenueChartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="furnitureDashboardRevenue" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#3525CD" stopOpacity={0.22} />
                                                <stop offset="95%" stopColor="#3525CD" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                        <XAxis
                                            dataKey="date"
                                            tick={{ fontSize: 11, fill: "#64748b" }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <YAxis
                                            tick={{ fontSize: 11, fill: "#64748b" }}
                                            axisLine={false}
                                            tickLine={false}
                                            width={72}
                                            tickFormatter={(v: number) =>
                                                v >= 1_000_000
                                                    ? `${(v / 1_000_000).toFixed(1)}M`
                                                    : v >= 1_000
                                                      ? `${Math.round(v / 1_000)}k`
                                                      : String(v)
                                            }
                                        />
                                        <ChartTooltip
                                            formatter={(value) => [formatMoney(Number(value ?? 0)), "Revenue"]}
                                            contentStyle={{
                                                borderRadius: "12px",
                                                border: "1px solid #e2e8f0",
                                                boxShadow: "0 8px 24px rgba(15, 23, 42, 0.08)",
                                                fontSize: "12px",
                                            }}
                                        />
                                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                                        <Area
                                            type="monotone"
                                            dataKey="revenue"
                                            name="Revenue"
                                            stroke="#3525CD"
                                            strokeWidth={2.25}
                                            fill="url(#furnitureDashboardRevenue)"
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </CardBody>
                </Card>

                <Card className="min-w-0">
                    <CardBody className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                                <h2 className="text-base font-bold text-slate-900">Top Selling Products</h2>
                                <p className="text-xs text-slate-500">Best performers by sales volume</p>
                            </div>
                            <Link href="/admin/products" className="text-xs font-semibold text-[#3525CD] hover:underline shrink-0">
                                Catalog
                            </Link>
                        </div>

                        {topProductsQuery.isLoading ? (
                            <div className="space-y-3">
                                {Array.from({ length: 5 }).map((_, i) => (
                                    <Skeleton key={i} className="h-12 w-full rounded-xl" />
                                ))}
                            </div>
                        ) : topProductsQuery.isError ? (
                            <div className="py-12 text-center text-xs text-slate-400">
                                Top products report is currently unavailable.
                            </div>
                        ) : topProducts.length === 0 ? (
                            <div className="py-12 text-center text-sm text-slate-400">
                                No top selling products data yet.
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {topProducts.map((prod, idx) => {
                                    const content = (
                                        <div className="flex items-center justify-between gap-3 py-3 group">
                                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                                <span
                                                    className={cn(
                                                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold tabular-nums",
                                                        idx === 0
                                                            ? "bg-[#7E3000]/10 text-[#7E3000]"
                                                            : "bg-slate-100 text-slate-600",
                                                    )}
                                                >
                                                    #{idx + 1}
                                                </span>
                                                {prod.thumbnail ? (
                                                    // eslint-disable-next-line @next/next/no-img-element
                                                    <img
                                                        src={prod.thumbnail}
                                                        alt={prod.name}
                                                        className="h-9 w-9 rounded-lg object-cover border border-slate-200 shrink-0"
                                                    />
                                                ) : (
                                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400 border border-slate-200/70">
                                                        <Package size={15} />
                                                    </div>
                                                )}
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-sm font-semibold text-slate-800 group-hover:text-[#3525CD] transition-colors min-w-0 break-words">
                                                        {prod.name}
                                                    </p>
                                                    <p className="text-xs text-slate-500 tabular-nums">
                                                        {prod.sold} sold
                                                    </p>
                                                </div>
                                            </div>
                                            <span className="text-xs font-bold text-slate-900 tabular-nums shrink-0">
                                                {formatMoney(prod.revenue)}
                                            </span>
                                        </div>
                                    );
                                    return prod.id ? (
                                        <Link key={String(prod.id)} href={`/admin/products/${prod.id}/edit`} className="block">
                                            {content}
                                        </Link>
                                    ) : (
                                        <div key={idx}>{content}</div>
                                    );
                                })}
                            </div>
                        )}
                    </CardBody>
                </Card>
            </div>

            {/* Recent Orders Table */}
            <Card>
                <CardBody className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                            <h2 className="text-base font-bold text-slate-900">Recent Orders</h2>
                            <p className="text-xs text-slate-500">Latest customer orders across the store</p>
                        </div>
                        <Link href="/admin/orders">
                            <Button variant="outline" size="sm">
                                View All Orders →
                            </Button>
                        </Link>
                    </div>

                    {ordersSampleQuery.isLoading ? (
                        <div className="space-y-2.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <Skeleton key={i} className="h-12 w-full rounded-xl" />
                            ))}
                        </div>
                    ) : ordersSampleQuery.isError ? (
                        <div className="py-10 text-center text-sm text-slate-500">
                            Unable to load recent orders right now.
                        </div>
                    ) : (
                        <Table
                            columns={orderColumns}
                            data={recentOrders}
                            keyExtractor={(order) => order.id}
                            emptyMessage="No recent orders found."
                        />
                    )}
                </CardBody>
            </Card>
        </PageWrapper>
    );
}

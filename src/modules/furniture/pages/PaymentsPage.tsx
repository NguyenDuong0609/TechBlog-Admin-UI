"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronDown, Code2, CreditCard, Eye, Loader2, RefreshCw, RotateCcw, Search } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { transition } from "@/motion/transitions";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, DataTableCard, DataTableFooter, DataTableToolbar, Drawer, Input, Modal } from "@/components/ui";
import { furnitureApi } from "../api";
import { formatDateTime, formatMoney, paymentStatusVariant } from "../format";
import { projectQueryKey } from "@/lib/query-keys";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { FurniturePaymentStatus } from "../types";

interface PaymentRecord {
    id: number;
    orderId?: number | null;
    invoiceNumber?: string | null;
    amount?: number | string;
    status?: string;
    method?: string;
    transactionId?: string | null;
    createdAt?: string;
}

export default function FurniturePaymentsPage() {
    const queryClient = useQueryClient();
    const [tab, setTab] = useState<"all" | "unmatched">("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [showDetailJson, setShowDetailJson] = useState(false);
    const [refundConfirmPayment, setRefundConfirmPayment] = useState<PaymentRecord | null>(null);
    const [codOrderId, setCodOrderId] = useState("");

    const listQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "payments", tab]),
        queryFn: async () => {
            const res =
                tab === "unmatched"
                    ? await furnitureApi.payments.unmatched({ page: 1, limit: 50 })
                    : await furnitureApi.payments.list({ page: 1, limit: 50 });
            const d = res.data as unknown;
            if (Array.isArray(d)) return d as PaymentRecord[];
            if (d && typeof d === "object" && "data" in d) return (d as { data: PaymentRecord[] }).data;
            if (d && typeof d === "object" && "items" in d) return (d as { items: PaymentRecord[] }).items;
            return [];
        },
    });

    const detailQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "payments", "detail", selectedId]),
        queryFn: async () => (await furnitureApi.payments.get(selectedId!)).data,
        enabled: selectedId !== null,
    });

    const acceptMutation = useMutation({
        mutationFn: (id: number) => furnitureApi.payments.accept(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "payments"]) });
            toast.success("Payment accepted");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to accept payment"),
    });

    const refundMutation = useMutation({
        mutationFn: (id: number) => furnitureApi.payments.refunded(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "payments"]) });
            toast.success("Marked as refunded");
            setRefundConfirmPayment(null);
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to mark refunded"),
    });

    const codMutation = useMutation({
        mutationFn: (orderId: number) => furnitureApi.payments.confirmCod(orderId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "payments"]) });
            toast.success("COD confirmed");
            setCodOrderId("");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to confirm COD"),
    });

    const filteredPayments = useMemo(() => {
        const payments = listQuery.data || [];
        const q = searchQuery.trim().toLowerCase();
        if (!q) return payments;
        return payments.filter((p) => {
            const orderStr = p.orderId != null ? String(p.orderId) : "";
            const txStr = (p.transactionId ?? "").toLowerCase();
            const invStr = (p.invoiceNumber ?? "").toLowerCase();
            return (
                String(p.id).includes(q) ||
                orderStr.includes(q) ||
                txStr.includes(q) ||
                invStr.includes(q)
            );
        });
    }, [listQuery.data, searchQuery]);

    const detailObj = detailQuery.data as unknown as PaymentRecord | undefined;

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Payments & SePay"
                description="Reconcile SePay bank transfers, unmatched payments, refunds, and COD confirmations"
                icon={CreditCard}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/orders" },
                    { label: "Payments" },
                ]}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
                            {([
                                { key: "all", label: "All Payments" },
                                { key: "unmatched", label: "Unmatched" },
                            ] as const).map((t) => (
                                <button
                                    key={t.key}
                                    type="button"
                                    onClick={() => setTab(t.key)}
                                    className={cn(
                                        "relative px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors",
                                        tab === t.key ? "text-white" : "text-slate-600 hover:text-slate-900",
                                    )}
                                >
                                    {tab === t.key && (
                                        <motion.span
                                            layoutId="payments-page-tab"
                                            className="absolute inset-0 rounded-lg bg-[#3525CD]"
                                            transition={transition}
                                        />
                                    )}
                                    <span className="relative z-10">{t.label}</span>
                                </button>
                            ))}
                        </div>
                        <Button size="sm" variant="secondary" icon={RefreshCw} onClick={() => listQuery.refetch()}>
                            Refresh
                        </Button>
                    </div>
                }
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="lg:col-span-2 rounded-xl border border-white/20 bg-white/70 backdrop-blur-sm shadow-sm overflow-hidden">
                    <div className="flex flex-wrap items-end gap-3 p-4">
                        <div className="flex-1 min-w-[200px]">
                            <Input
                                label="Confirm COD by Order ID"
                                type="number"
                                placeholder="Order ID..."
                                value={codOrderId}
                                onChange={(e) => setCodOrderId(e.target.value)}
                                fullWidth
                            />
                        </div>
                        <Button
                            isLoading={codMutation.isPending}
                            disabled={!codOrderId || Number(codOrderId) <= 0}
                            onClick={() => codMutation.mutate(Number(codOrderId))}
                        >
                            Confirm COD Paid
                        </Button>
                    </div>
                </div>
            </div>

            <DataTableCard>
                <DataTableToolbar>
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex-1 min-w-[220px]">
                            <Input
                                placeholder="Search by Order ID, Transaction ID, or Invoice..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                leftIcon={Search}
                                fullWidth
                            />
                        </div>
                        {searchQuery && (
                            <Button
                                size="sm"
                                variant="ghost"
                                icon={RotateCcw}
                                onClick={() => setSearchQuery("")}
                            >
                                Reset
                            </Button>
                        )}
                        <span className="text-xs font-medium text-slate-600 tabular-nums ml-auto">
                            {filteredPayments.length} payment{filteredPayments.length === 1 ? "" : "s"}
                        </span>
                    </div>
                </DataTableToolbar>

                {listQuery.isLoading ? (
                    <div className="flex h-40 items-center justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                    </div>
                ) : listQuery.error ? (
                    <p className="p-6 text-sm text-rose-600">{(listQuery.error as Error).message}</p>
                ) : filteredPayments.length === 0 ? (
                    <p className="py-12 text-center text-sm text-slate-500">No payment records found.</p>
                ) : (
                    <div className="divide-y divide-slate-200 px-5">
                        {filteredPayments.map((p) => {
                            const upperStatus = (p.status ?? "").toUpperCase();
                            const isPaidOrAccepted = upperStatus === "PAID" || upperStatus === "COMPLETED" || upperStatus === "ACCEPTED";
                            const isRefunded = upperStatus === "REFUNDED";

                            return (
                                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm hover:bg-violet-50/30 -mx-5 px-5 transition-colors">
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-semibold text-slate-900 tabular-nums">
                                                Payment #{p.id}
                                            </span>
                                            {p.orderId && <Badge variant="info" size="sm">Order #{p.orderId}</Badge>}
                                            {p.status && (
                                                <Badge variant={paymentStatusVariant(p.status as FurniturePaymentStatus)} size="sm" dot>
                                                    {p.status}
                                                </Badge>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                                            Amount: <strong className="text-slate-900">{formatMoney(p.amount)}</strong>
                                            {p.method ? ` · ${p.method.replace(/_/g, " ")}` : ""}
                                            {p.transactionId ? ` · Tx: ${p.transactionId}` : ""}
                                            {p.invoiceNumber ? ` · Invoice: ${p.invoiceNumber}` : ""}
                                            {p.createdAt ? ` · ${formatDateTime(p.createdAt)}` : ""}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            icon={Eye}
                                            onClick={() => {
                                                setShowDetailJson(false);
                                                setSelectedId(p.id);
                                            }}
                                        >
                                            Inspect
                                        </Button>
                                        {!isPaidOrAccepted && !isRefunded && (
                                            <Button
                                                size="sm"
                                                variant="secondary"
                                                icon={Check}
                                                isLoading={acceptMutation.isPending}
                                                onClick={() => acceptMutation.mutate(p.id)}
                                            >
                                                Accept
                                            </Button>
                                        )}
                                        {!isRefunded && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                icon={RotateCcw}
                                                onClick={() => setRefundConfirmPayment(p)}
                                            >
                                                Refunded
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                <DataTableFooter className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                    <span>Showing {filteredPayments.length} records</span>
                    <span>{tab === "unmatched" ? "Unmatched queue" : "All payments"}</span>
                </DataTableFooter>
            </DataTableCard>

            <Drawer
                isOpen={selectedId !== null}
                onClose={() => setSelectedId(null)}
                title={`Payment #${selectedId}`}
                badge={
                    detailObj?.status ? (
                        <Badge variant={paymentStatusVariant(detailObj.status as FurniturePaymentStatus)} size="sm" dot>
                            {detailObj.status}
                        </Badge>
                    ) : undefined
                }
                footer={
                    <div className="flex justify-end">
                        <Button variant="outline" onClick={() => setSelectedId(null)}>
                            Close
                        </Button>
                    </div>
                }
            >
                {detailQuery.isLoading ? (
                    <div className="flex justify-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                    </div>
                ) : detailObj ? (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {[
                                { label: "Payment ID", value: `#${detailObj.id ?? selectedId}` },
                                { label: "Order ID", value: detailObj.orderId ? `#${detailObj.orderId}` : "—" },
                                { label: "Amount", value: formatMoney(detailObj.amount) },
                                {
                                    label: "Method",
                                    value: detailObj.method ? String(detailObj.method).replace(/_/g, " ") : "—",
                                },
                                { label: "Transaction ID", value: detailObj.transactionId || "—" },
                                { label: "Invoice", value: detailObj.invoiceNumber || "—" },
                                {
                                    label: "Created At",
                                    value: detailObj.createdAt ? formatDateTime(detailObj.createdAt) : "—",
                                },
                            ].map((field) => (
                                <div key={field.label} className="min-w-0 rounded-xl border border-slate-300 bg-slate-50/70 p-3">
                                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                        {field.label}
                                    </span>
                                    <span className="mt-1 block min-w-0 text-xs font-semibold text-slate-800 break-all tabular-nums">
                                        {field.value}
                                    </span>
                                </div>
                            ))}
                            <div className="min-w-0 rounded-xl border border-slate-300 bg-slate-50/70 p-3">
                                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    Status
                                </span>
                                <div className="mt-1">
                                    <Badge variant={paymentStatusVariant((detailObj.status || "PENDING") as FurniturePaymentStatus)} size="sm" dot>
                                        {detailObj.status || "UNKNOWN"}
                                    </Badge>
                                </div>
                            </div>
                        </div>

                        <div className="pt-1">
                            <Button
                                size="sm"
                                variant="ghost"
                                icon={Code2}
                                onClick={() => setShowDetailJson((v) => !v)}
                                className="text-xs text-slate-500"
                            >
                                View Raw JSON
                                <ChevronDown
                                    size={14}
                                    className={cn("ml-1 transition-transform", showDetailJson && "rotate-180")}
                                />
                            </Button>
                            <AnimatePresence initial={false}>
                                {showDetailJson && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: "auto", opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={transition}
                                        className="overflow-hidden mt-2"
                                    >
                                        <pre className="max-h-72 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                                            {JSON.stringify(detailQuery.data, null, 2)}
                                        </pre>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                ) : null}
            </Drawer>

            <Modal
                isOpen={Boolean(refundConfirmPayment)}
                onClose={() => setRefundConfirmPayment(null)}
                title={`Confirm Refund · Payment #${refundConfirmPayment?.id ?? ""}`}
                size="sm"
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={() => setRefundConfirmPayment(null)}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            isLoading={refundMutation.isPending}
                            onClick={() => refundConfirmPayment && refundMutation.mutate(refundConfirmPayment.id)}
                        >
                            Mark as Refunded
                        </Button>
                    </div>
                }
            >
                <p className="text-sm text-slate-600">
                    Are you sure you want to mark payment{" "}
                    <strong className="text-slate-900">#{refundConfirmPayment?.id}</strong>{" "}
                    ({formatMoney(refundConfirmPayment?.amount)}) as <strong>REFUNDED</strong>?
                </p>
            </Modal>
        </PageWrapper>
    );
}

"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CreditCard, Eye, Loader2, RefreshCw, RotateCcw } from "lucide-react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody, Input, Modal } from "@/components/ui";
import { furnitureApi } from "../api";
import { formatDateTime, formatMoney, paymentStatusVariant } from "../format";
import { projectQueryKey } from "@/lib/query-keys";
import { toast } from "@/lib/toast";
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
    const [selectedId, setSelectedId] = useState<number | null>(null);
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

    const payments = listQuery.data || [];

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
                    <div className="flex items-center gap-2">
                        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                            <button
                                type="button"
                                onClick={() => setTab("all")}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md transition ${
                                    tab === "all" ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"
                                }`}
                            >
                                All Payments
                            </button>
                            <button
                                type="button"
                                onClick={() => setTab("unmatched")}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md transition ${
                                    tab === "unmatched" ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"
                                }`}
                            >
                                Unmatched
                            </button>
                        </div>
                        <Button size="sm" variant="secondary" icon={RefreshCw} onClick={() => listQuery.refetch()}>
                            Refresh
                        </Button>
                    </div>
                }
            />

            <Card>
                <CardBody className="flex flex-wrap items-end gap-3">
                    <div className="w-64">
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
                </CardBody>
            </Card>

            <Card>
                <CardBody>
                    {listQuery.isLoading ? (
                        <div className="flex h-40 items-center justify-center">
                            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                        </div>
                    ) : listQuery.error ? (
                        <p className="text-sm text-red-600">{(listQuery.error as Error).message}</p>
                    ) : payments.length === 0 ? (
                        <p className="py-10 text-center text-sm text-slate-400">No payment records found.</p>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {payments.map((p) => (
                                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="font-semibold text-slate-800">
                                                Payment #{p.id}
                                            </span>
                                            {p.orderId && <Badge variant="info" size="sm">Order #{p.orderId}</Badge>}
                                            {p.status && (
                                                <Badge variant={paymentStatusVariant(p.status as FurniturePaymentStatus)} size="sm">
                                                    {p.status}
                                                </Badge>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-500">
                                            Amount: <strong>{formatMoney(p.amount)}</strong>
                                            {p.method ? ` · ${p.method}` : ""}
                                            {p.invoiceNumber ? ` · Invoice: ${p.invoiceNumber}` : ""}
                                            {p.createdAt ? ` · ${formatDateTime(p.createdAt)}` : ""}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <Button size="sm" variant="ghost" onClick={() => setSelectedId(p.id)}>
                                            <Eye size={14} />
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="secondary"
                                            icon={Check}
                                            onClick={() => acceptMutation.mutate(p.id)}
                                        >
                                            Accept
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            icon={RotateCcw}
                                            onClick={() => refundMutation.mutate(p.id)}
                                        >
                                            Refunded
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardBody>
            </Card>

            <Modal
                isOpen={selectedId !== null}
                onClose={() => setSelectedId(null)}
                title={`Payment #${selectedId}`}
                size="lg"
            >
                {detailQuery.isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                ) : (
                    <pre className="max-h-96 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                        {JSON.stringify(detailQuery.data, null, 2)}
                    </pre>
                )}
            </Modal>
        </PageWrapper>
    );
}


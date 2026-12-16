"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calculator, Edit2, Loader2, Plus, Search, Trash2, Truck } from "lucide-react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody, DataTableCard, DataTableFooter, DataTableToolbar, Input, Modal, Toggle } from "@/components/ui";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { furnitureApi } from "../api";
import { formatMoney } from "../format";
import { projectQueryKey } from "@/lib/query-keys";
import { toast } from "@/lib/toast";

interface ShippingRuleRecord {
    id: number;
    name: string;
    minOrderValue: number | string;
    maxOrderValue?: number | string | null;
    fee: number | string;
    freeAbove?: number | string | null;
    isDefault?: boolean;
}

export default function FurnitureShippingRulesPage() {
    const queryClient = useQueryClient();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editing, setEditing] = useState<ShippingRuleRecord | null>(null);
    const [deleting, setDeleting] = useState<ShippingRuleRecord | null>(null);
    const [form, setForm] = useState({
        name: "",
        minOrderValue: "0",
        maxOrderValue: "",
        fee: "30000",
        freeAbove: "",
        isDefault: false,
    });

    const [calcCity, setCalcCity] = useState("Hà Nội");
    const [calcAmount, setCalcAmount] = useState("500000");
    const [calcResult, setCalcResult] = useState<unknown>(null);
    const [rulesSearch, setRulesSearch] = useState("");

    const listQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "shipping-rules"]),
        queryFn: async () => (await furnitureApi.shippingRules.list()).data as ShippingRuleRecord[],
    });

    const saveMutation = useMutation({
        mutationFn: async () => {
            const payload: Record<string, unknown> = {
                name: form.name.trim(),
                minOrderValue: Number(form.minOrderValue || 0),
                fee: Number(form.fee || 0),
                isDefault: form.isDefault,
                ...(form.maxOrderValue.trim() ? { maxOrderValue: Number(form.maxOrderValue) } : {}),
                ...(form.freeAbove.trim() ? { freeAbove: Number(form.freeAbove) } : {}),
            };
            if (editing) return furnitureApi.shippingRules.update(editing.id, payload);
            return furnitureApi.shippingRules.create(payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "shipping-rules"]) });
            toast.success(editing ? "Shipping rule updated" : "Shipping rule created");
            setIsFormOpen(false);
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to save rule"),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => furnitureApi.shippingRules.remove(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "shipping-rules"]) });
            toast.success("Shipping rule deleted");
            setDeleting(null);
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to delete rule"),
    });

    const calcMutation = useMutation({
        mutationFn: () =>
            furnitureApi.shippingRules.calculate({
                city: calcCity.trim(),
                orderAmount: Number(calcAmount) || 0,
            }),
        onSuccess: (res) => setCalcResult(res.data),
        onError: (err) => toast.error(err instanceof Error ? err.message : "Calculation failed"),
    });

    const rules = listQuery.data || [];
    const filteredRules = rulesSearch.trim()
        ? rules.filter((r) => r.name.toLowerCase().includes(rulesSearch.trim().toLowerCase()))
        : rules;

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Shipping Rules"
                description="Configure delivery fee tiers and free-shipping thresholds"
                icon={Truck}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/orders" },
                    { label: "Shipping Rules" },
                ]}
                actions={
                    <Button
                        icon={Plus}
                        onClick={() => {
                            setEditing(null);
                            setForm({
                                name: "",
                                minOrderValue: "0",
                                maxOrderValue: "",
                                fee: "30000",
                                freeAbove: "",
                                isDefault: false,
                            });
                            setIsFormOpen(true);
                        }}
                    >
                        Add Rule
                    </Button>
                }
            />

            <Card>
                <CardBody className="space-y-4">
                    <h2 className="text-sm font-semibold text-slate-800">Shipping Fee Calculator</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                        <Input label="City" value={calcCity} onChange={(e) => setCalcCity(e.target.value)} fullWidth />
                        <Input label="Order Amount (VND)" type="number" value={calcAmount} onChange={(e) => setCalcAmount(e.target.value)} fullWidth />
                        <Button icon={Calculator} isLoading={calcMutation.isPending} onClick={() => calcMutation.mutate()}>
                            Calculate Fee
                        </Button>
                    </div>
                    {calcResult !== null && (() => {
                        const resObj = calcResult as Record<string, unknown>;
                        const feeVal = Number(resObj.fee ?? resObj.shippingFee ?? resObj.amount ?? 0);
                        const isFree = Boolean(resObj.isFree ?? resObj.freeShipping) || feeVal === 0;
                        const ruleName = resObj.ruleName ?? (resObj.rule as { name?: string } | undefined)?.name ?? resObj.name;

                        return (
                            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                        Shipping Fee
                                    </p>
                                    <p className="mt-1 text-xl font-black text-slate-900 tabular-nums">
                                        {isFree ? "Free" : formatMoney(feeVal)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                        Eligibility
                                    </p>
                                    <div className="mt-1">
                                        <Badge variant={isFree ? "success" : "info"} size="sm" dot>
                                            {isFree ? "Free Shipping Qualified" : "Standard Rate"}
                                        </Badge>
                                    </div>
                                </div>
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                        Applied Rule
                                    </p>
                                    <p className="mt-1 text-sm font-semibold text-slate-800">
                                        {ruleName ? String(ruleName) : "Default tier"}
                                    </p>
                                </div>
                            </div>
                        );
                    })()}
                </CardBody>
            </Card>

            <DataTableCard>
                <DataTableToolbar>
                    <div className="flex-1 min-w-[200px]">
                        <Input
                            placeholder="Search rules..."
                            value={rulesSearch}
                            onChange={(e) => setRulesSearch(e.target.value)}
                            leftIcon={Search}
                            fullWidth
                        />
                    </div>
                </DataTableToolbar>

                {listQuery.isLoading ? (
                    <div className="flex h-40 items-center justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                    </div>
                ) : filteredRules.length === 0 ? (
                    <p className="py-10 text-center text-sm text-slate-400">No shipping rules configured.</p>
                ) : (
                    <div className="divide-y divide-gray-100 px-4">
                        {filteredRules.map((r) => (
                                <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm hover:bg-violet-50/30 transition-colors">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="font-semibold text-slate-800">{r.name}</span>
                                            {r.isDefault && <Badge variant="success" size="sm">Default</Badge>}
                                        </div>
                                        <p className="text-xs text-slate-500">
                                            Min order: {formatMoney(r.minOrderValue)}
                                            {r.maxOrderValue != null ? ` · Max: ${formatMoney(r.maxOrderValue)}` : ""}
                                            {" · "}Fee: <strong>{formatMoney(r.fee)}</strong>
                                            {r.freeAbove != null ? ` · Free above: ${formatMoney(r.freeAbove)}` : ""}
                                        </p>
                                    </div>
                                    <div className="flex gap-1">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => {
                                                setEditing(r);
                                                setForm({
                                                    name: r.name,
                                                    minOrderValue: String(r.minOrderValue ?? 0),
                                                    maxOrderValue: r.maxOrderValue != null ? String(r.maxOrderValue) : "",
                                                    fee: String(r.fee ?? 0),
                                                    freeAbove: r.freeAbove != null ? String(r.freeAbove) : "",
                                                    isDefault: Boolean(r.isDefault),
                                                });
                                                setIsFormOpen(true);
                                            }}
                                        >
                                            <Edit2 size={14} /> Edit
                                        </Button>
                                        <Button variant="ghost" size="sm" className="text-red-500 hover:bg-red-50" onClick={() => setDeleting(r)}>
                                            <Trash2 size={14} /> Delete
                                        </Button>
                                    </div>
                                </div>
                            ))}
                    </div>
                )}
                <DataTableFooter>
                    <span className="text-sm text-gray-500">{filteredRules.length} rule{filteredRules.length === 1 ? "" : "s"}</span>
                </DataTableFooter>
            </DataTableCard>

            <Modal
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                title={editing ? "Edit Shipping Rule" : "New Shipping Rule"}
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={() => setIsFormOpen(false)}>Cancel</Button>
                        <Button isLoading={saveMutation.isPending} disabled={!form.name.trim()} onClick={() => saveMutation.mutate()}>
                            {editing ? "Save Changes" : "Create Rule"}
                        </Button>
                    </div>
                }
            >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label="Rule Name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} fullWidth required />
                    <Input label="Fee (VND)" type="number" value={form.fee} onChange={(e) => setForm((f) => ({ ...f, fee: e.target.value }))} fullWidth required />
                    <Input label="Min Order Value" type="number" value={form.minOrderValue} onChange={(e) => setForm((f) => ({ ...f, minOrderValue: e.target.value }))} fullWidth />
                    <Input label="Max Order Value (optional)" type="number" value={form.maxOrderValue} onChange={(e) => setForm((f) => ({ ...f, maxOrderValue: e.target.value }))} fullWidth />
                    <Input label="Free Above (optional)" type="number" value={form.freeAbove} onChange={(e) => setForm((f) => ({ ...f, freeAbove: e.target.value }))} fullWidth />
                    <div className="flex items-end pb-1">
                        <Toggle
                            label="Default rule"
                            checked={form.isDefault}
                            onChange={(checked) => setForm((f) => ({ ...f, isDefault: checked }))}
                        />
                    </div>
                </div>
            </Modal>

            <ConfirmDeleteModal
                isOpen={!!deleting}
                onClose={() => setDeleting(null)}
                onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
                title="Delete Shipping Rule"
                itemName={deleting?.name}
                isLoading={deleteMutation.isPending}
            />
        </PageWrapper>
    );
}


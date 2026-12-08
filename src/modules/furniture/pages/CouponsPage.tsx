"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Edit2, Loader2, Plus, Ticket, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody, Input, Modal, Select } from "@/components/ui";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { furnitureApi } from "../api";
import { formatDateTime, formatMoney } from "../format";
import { projectQueryKey } from "@/lib/query-keys";
import { toast } from "@/lib/toast";

interface CouponRecord {
    id: number;
    code: string;
    type: "PERCENT" | "FIXED";
    value: number | string;
    minOrderAmount?: number | string;
    maxDiscount?: number | string | null;
    usageLimit?: number | null;
    usagePerUser?: number | null;
    usedCount?: number;
    startAt?: string | null;
    endAt?: string | null;
    isActive?: boolean;
}

export default function FurnitureCouponsPage() {
    const queryClient = useQueryClient();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editing, setEditing] = useState<CouponRecord | null>(null);
    const [deleting, setDeleting] = useState<CouponRecord | null>(null);

    const [form, setForm] = useState({
        code: "",
        type: "PERCENT" as "PERCENT" | "FIXED",
        value: "",
        minOrderAmount: "0",
        maxDiscount: "",
        usageLimit: "",
        usagePerUser: "",
        startAt: "",
        endAt: "",
        isActive: true,
    });

    // Validate coupon tool
    const [testCode, setTestCode] = useState("");
    const [testAmount, setTestAmount] = useState("500000");
    const [testResult, setTestResult] = useState<unknown>(null);

    const listQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "coupons"]),
        queryFn: async () => {
            const res = await furnitureApi.coupons.list();
            const d = res.data;
            return (Array.isArray(d) ? d : d?.data || []) as CouponRecord[];
        },
    });

    const saveMutation = useMutation({
        mutationFn: async () => {
            const payload: Record<string, unknown> = {
                code: form.code.trim().toUpperCase(),
                type: form.type,
                value: Number(form.value),
                minOrderAmount: Number(form.minOrderAmount || 0),
                ...(form.maxDiscount.trim() ? { maxDiscount: Number(form.maxDiscount) } : {}),
                ...(form.usageLimit.trim() ? { usageLimit: Number(form.usageLimit) } : {}),
                ...(form.usagePerUser.trim() ? { usagePerUser: Number(form.usagePerUser) } : {}),
                ...(form.startAt ? { startAt: new Date(form.startAt).toISOString() } : {}),
                ...(form.endAt ? { endAt: new Date(form.endAt).toISOString() } : {}),
                ...(editing ? { isActive: form.isActive } : {}),
            };
            if (editing) return furnitureApi.coupons.update(editing.id, payload);
            return furnitureApi.coupons.create(payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "coupons"]) });
            toast.success(editing ? "Coupon updated" : "Coupon created");
            setIsFormOpen(false);
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to save coupon"),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => furnitureApi.coupons.remove(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "coupons"]) });
            toast.success("Coupon deleted");
            setDeleting(null);
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to delete coupon"),
    });

    const validateMutation = useMutation({
        mutationFn: () =>
            furnitureApi.coupons.validate({
                code: testCode.trim().toUpperCase(),
                orderAmount: Number(testAmount) || 0,
            }),
        onSuccess: (res) => {
            setTestResult(res.data);
            toast.success("Coupon is valid");
        },
        onError: (err) => {
            setTestResult({ error: err instanceof Error ? err.message : "Invalid coupon" });
            toast.error(err instanceof Error ? err.message : "Invalid coupon");
        },
    });

    const openCreate = () => {
        setEditing(null);
        setForm({
            code: "",
            type: "PERCENT",
            value: "",
            minOrderAmount: "0",
            maxDiscount: "",
            usageLimit: "",
            usagePerUser: "",
            startAt: "",
            endAt: "",
            isActive: true,
        });
        setIsFormOpen(true);
    };

    const openEdit = (c: CouponRecord) => {
        setEditing(c);
        setForm({
            code: c.code,
            type: c.type,
            value: String(c.value),
            minOrderAmount: String(c.minOrderAmount ?? 0),
            maxDiscount: c.maxDiscount != null ? String(c.maxDiscount) : "",
            usageLimit: c.usageLimit != null ? String(c.usageLimit) : "",
            usagePerUser: c.usagePerUser != null ? String(c.usagePerUser) : "",
            startAt: c.startAt ? c.startAt.slice(0, 16) : "",
            endAt: c.endAt ? c.endAt.slice(0, 16) : "",
            isActive: c.isActive ?? true,
        });
        setIsFormOpen(true);
    };

    const coupons = listQuery.data || [];

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Coupons"
                description="Create, manage, and validate discount coupons"
                icon={Ticket}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/orders" },
                    { label: "Coupons" },
                ]}
                actions={
                    <Button icon={Plus} onClick={openCreate}>
                        Add Coupon
                    </Button>
                }
            />

            <Card>
                <CardBody className="space-y-3">
                    <h2 className="text-sm font-semibold text-slate-800">Validate Coupon (`POST /coupons/validate`)</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                        <Input label="Coupon Code" placeholder="SALE20" value={testCode} onChange={(e) => setTestCode(e.target.value)} fullWidth />
                        <Input label="Order Amount (VND)" type="number" value={testAmount} onChange={(e) => setTestAmount(e.target.value)} fullWidth />
                        <Button
                            icon={CheckCircle2}
                            isLoading={validateMutation.isPending}
                            disabled={!testCode.trim()}
                            onClick={() => validateMutation.mutate()}
                        >
                            Validate
                        </Button>
                    </div>
                    {testResult !== null && (
                        <pre className="rounded-lg bg-slate-900 p-3 text-xs text-slate-100 overflow-auto">
                            {JSON.stringify(testResult, null, 2)}
                        </pre>
                    )}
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
                    ) : coupons.length === 0 ? (
                        <p className="py-10 text-center text-sm text-slate-400">No coupons found.</p>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {coupons.map((c) => (
                                <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono font-bold text-slate-800">{c.code}</span>
                                            <Badge variant="primary" size="sm">
                                                {c.type === "PERCENT" ? `${c.value}%` : formatMoney(c.value)}
                                            </Badge>
                                            <Badge variant={c.isActive !== false ? "success" : "default"} size="sm">
                                                {c.isActive !== false ? "Active" : "Inactive"}
                                            </Badge>
                                        </div>
                                        <p className="text-xs text-slate-500">
                                            Min order: {formatMoney(c.minOrderAmount ?? 0)}
                                            {c.maxDiscount ? ` · Max discount: ${formatMoney(c.maxDiscount)}` : ""}
                                            {c.endAt ? ` · Ends: ${formatDateTime(c.endAt)}` : ""}
                                        </p>
                                    </div>
                                    <div className="flex gap-1">
                                        <Button variant="ghost" size="sm" onClick={() => openEdit(c)}>
                                            <Edit2 size={14} />
                                        </Button>
                                        <Button variant="ghost" size="sm" className="text-red-500 hover:bg-red-50" onClick={() => setDeleting(c)}>
                                            <Trash2 size={14} />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardBody>
            </Card>

            <Modal
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                title={editing ? "Edit Coupon" : "Create Coupon"}
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={() => setIsFormOpen(false)}>Cancel</Button>
                        <Button
                            isLoading={saveMutation.isPending}
                            disabled={!form.code.trim() || !form.value}
                            onClick={() => saveMutation.mutate()}
                        >
                            {editing ? "Save Changes" : "Create Coupon"}
                        </Button>
                    </div>
                }
            >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label="Code" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} fullWidth required />
                    <Select
                        label="Discount Type"
                        options={[
                            { value: "PERCENT", label: "Percent (%)" },
                            { value: "FIXED", label: "Fixed Amount (VND)" },
                        ]}
                        value={form.type}
                        onChange={(val) => setForm((f) => ({ ...f, type: val as "PERCENT" | "FIXED" }))}
                        fullWidth
                    />
                    <Input label="Value" type="number" value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))} fullWidth required />
                    <Input label="Min Order Amount" type="number" value={form.minOrderAmount} onChange={(e) => setForm((f) => ({ ...f, minOrderAmount: e.target.value }))} fullWidth />
                    <Input label="Max Discount (optional)" type="number" value={form.maxDiscount} onChange={(e) => setForm((f) => ({ ...f, maxDiscount: e.target.value }))} fullWidth />
                    <Input label="Usage Limit (optional)" type="number" value={form.usageLimit} onChange={(e) => setForm((f) => ({ ...f, usageLimit: e.target.value }))} fullWidth />
                    <Input label="Start At" type="datetime-local" value={form.startAt} onChange={(e) => setForm((f) => ({ ...f, startAt: e.target.value }))} fullWidth />
                    <Input label="End At" type="datetime-local" value={form.endAt} onChange={(e) => setForm((f) => ({ ...f, endAt: e.target.value }))} fullWidth />
                    {editing && (
                        <label className="flex items-center gap-2 text-sm text-slate-700 col-span-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={form.isActive}
                                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                                className="h-4 w-4 accent-indigo-600"
                            />
                            Active
                        </label>
                    )}
                </div>
            </Modal>

            <ConfirmDeleteModal
                isOpen={!!deleting}
                onClose={() => setDeleting(null)}
                onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
                title="Delete Coupon"
                itemName={deleting?.code}
                isLoading={deleteMutation.isPending}
            />
        </PageWrapper>
    );
}


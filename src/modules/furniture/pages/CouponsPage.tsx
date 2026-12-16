"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ChevronDown, Code2, Edit2, Loader2, Plus, Search, Ticket, Trash2, XCircle } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { transition } from "@/motion/transitions";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody, DataTableCard, DataTableFooter, DataTableToolbar, Input, Modal, Select, Toggle } from "@/components/ui";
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
    const [nowMs] = useState(() => Date.now());
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editing, setEditing] = useState<CouponRecord | null>(null);
    const [deleting, setDeleting] = useState<CouponRecord | null>(null);
    const [couponSearch, setCouponSearch] = useState("");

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
    const [showRawTestJson, setShowRawTestJson] = useState(false);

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
    const filteredCoupons = couponSearch.trim()
        ? coupons.filter((c) => c.code.toLowerCase().includes(couponSearch.trim().toLowerCase()))
        : coupons;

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
                <CardBody className="space-y-4">
                    <h2 className="text-sm font-semibold text-slate-800">Validate Coupon</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                        <Input label="Coupon Code" placeholder="SALE20" value={testCode} onChange={(e) => setTestCode(e.target.value)} fullWidth />
                        <Input label="Order Amount (VND)" type="number" value={testAmount} onChange={(e) => setTestAmount(e.target.value)} fullWidth />
                        <Button
                            icon={CheckCircle2}
                            isLoading={validateMutation.isPending}
                            disabled={!testCode.trim()}
                            onClick={() => {
                                setShowRawTestJson(false);
                                validateMutation.mutate();
                            }}
                        >
                            Validate
                        </Button>
                    </div>
                    {testResult !== null && (() => {
                        const resObj = testResult as Record<string, unknown>;
                        const errText = resObj.error ? String(resObj.error) : null;
                        const isValid = !errText && resObj.valid !== false;
                        const discount = resObj.discountAmount ?? resObj.discount ?? resObj.amount;
                        const finalAmount = resObj.finalAmount;

                        return (
                            <div
                                className={cn(
                                    "rounded-xl border p-4 space-y-3",
                                    isValid ? "border-emerald-200 bg-emerald-50/60" : "border-red-200 bg-red-50/60",
                                )}
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        {isValid ? (
                                            <CheckCircle2 size={16} className="text-emerald-600" />
                                        ) : (
                                            <XCircle size={16} className="text-red-600" />
                                        )}
                                        <Badge variant={isValid ? "success" : "danger"} size="sm">
                                            {isValid ? "Valid Coupon" : "Invalid Coupon"}
                                        </Badge>
                                        {discount !== undefined && (
                                            <span className="text-sm font-bold text-slate-900 tabular-nums">
                                                Discount: {formatMoney(discount as number | string)}
                                            </span>
                                        )}
                                        {finalAmount !== undefined && (
                                            <span className="text-xs text-slate-600 tabular-nums">
                                                · Final: {formatMoney(finalAmount as number | string)}
                                            </span>
                                        )}
                                    </div>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        icon={Code2}
                                        onClick={() => setShowRawTestJson((v) => !v)}
                                        className="h-7 px-2 text-xs text-slate-600"
                                    >
                                        Raw JSON
                                        <ChevronDown
                                            size={13}
                                            className={cn("ml-1 transition-transform", showRawTestJson && "rotate-180")}
                                        />
                                    </Button>
                                </div>
                                {errText && <p className="text-xs font-medium text-red-700">{errText}</p>}
                                <AnimatePresence initial={false}>
                                    {showRawTestJson && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={transition}
                                            className="overflow-hidden"
                                        >
                                            <pre className="rounded-lg bg-slate-900 p-3 text-xs text-slate-100 overflow-auto">
                                                {JSON.stringify(testResult, null, 2)}
                                            </pre>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        );
                    })()}
                </CardBody>
            </Card>

            <DataTableCard>
                <DataTableToolbar>
                    <div className="flex-1 min-w-[200px]">
                        <Input
                            placeholder="Search coupons..."
                            value={couponSearch}
                            onChange={(e) => setCouponSearch(e.target.value)}
                            leftIcon={Search}
                            fullWidth
                        />
                    </div>
                </DataTableToolbar>

                {listQuery.isLoading ? (
                    <div className="flex h-40 items-center justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                    </div>
                ) : listQuery.error ? (
                    <p className="p-4 text-sm text-red-600">{(listQuery.error as Error).message}</p>
                ) : filteredCoupons.length === 0 ? (
                    <p className="py-10 text-center text-sm text-slate-400">No coupons found.</p>
                ) : (
                    <div className="divide-y divide-gray-100 px-4">
                        {filteredCoupons.map((c) => {
                                const isExpired = Boolean(c.endAt && new Date(c.endAt).getTime() < nowMs);
                                const used = c.usedCount ?? 0;
                                const limit = c.usageLimit ?? 0;
                                const usagePct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;

                                return (
                                    <div key={c.id} className="flex flex-wrap items-center justify-between gap-4 py-3.5 text-sm hover:bg-violet-50/30 transition-colors">
                                        <div className="space-y-1.5 min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-mono font-bold text-slate-800">{c.code}</span>
                                                <Badge variant="primary" size="sm">
                                                    {c.type === "PERCENT" ? `${c.value}%` : formatMoney(c.value)}
                                                </Badge>
                                                <Badge variant={c.isActive !== false ? "success" : "default"} size="sm">
                                                    {c.isActive !== false ? "Active" : "Inactive"}
                                                </Badge>
                                                {isExpired && (
                                                    <Badge variant="danger" size="sm">
                                                        Expired
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="text-xs text-slate-500">
                                                Min order: {formatMoney(c.minOrderAmount ?? 0)}
                                                {c.maxDiscount ? ` · Max discount: ${formatMoney(c.maxDiscount)}` : ""}
                                                {c.endAt ? ` · Ends: ${formatDateTime(c.endAt)}` : ""}
                                            </p>
                                            {limit > 0 && (
                                                <div className="max-w-xs space-y-1 pt-0.5">
                                                    <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                                                        <span>Usage</span>
                                                        <span className="font-semibold text-slate-700">
                                                            {used} / {limit} ({usagePct}%)
                                                        </span>
                                                    </div>
                                                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                                                        <div
                                                            className="h-full rounded-full bg-[#3525CD] transition-all"
                                                            style={{ width: `${usagePct}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex gap-1 shrink-0">
                                            <Button variant="ghost" size="sm" onClick={() => openEdit(c)}>
                                                <Edit2 size={14} /> Edit
                                            </Button>
                                            <Button variant="ghost" size="sm" className="text-red-500 hover:bg-red-50" onClick={() => setDeleting(c)}>
                                                <Trash2 size={14} /> Delete
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                    </div>
                )}
                <DataTableFooter>
                    <span className="text-sm text-gray-500">{filteredCoupons.length} coupon{filteredCoupons.length === 1 ? "" : "s"}</span>
                </DataTableFooter>
            </DataTableCard>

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
                        <div className="col-span-2 pt-1">
                            <Toggle
                                label="Active"
                                description="Allow customers to apply this coupon"
                                checked={form.isActive}
                                onChange={(checked) => setForm((f) => ({ ...f, isActive: checked }))}
                            />
                        </div>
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


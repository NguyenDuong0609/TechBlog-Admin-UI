"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import {
    Avatar,
    Badge,
    Button,
    DataTableCard,
    DataTableFooter,
    DataTableToolbar,
    Input,
    Modal,
    Pagination,
    Select,
    Table,
    type TableColumn,
} from "@/components/ui";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { formatDateTime } from "../format";
import {
    useDeleteFurnitureCustomer,
    useFurnitureCustomers,
    useUpdateFurnitureCustomer,
} from "../hooks";
import { furnitureApi } from "../api";
import { toast } from "@/lib/toast";
import type { FurnitureUser } from "../types";
import { Calendar, Edit, Mail, Phone, Search, ShieldCheck, Trash2, Users, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { slideInRight } from "@/motion/variants";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

const roleOptions = [
    { value: "all", label: "All roles" },
    { value: "USER", label: "Customer" },
    { value: "ADMIN", label: "Admin" },
];

interface CustomerFormState {
    name: string;
    phone: string;
    avatar: string;
    roleIds: number[];
}

const DEFAULT_ROLE_PRESETS = [
    { id: 1, name: "ADMIN" },
    { id: 2, name: "USER" },
];

export default function FurnitureCustomersPage() {
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [role, setRole] = useState("USER");
    const [detailCustomer, setDetailCustomer] = useState<FurnitureUser | null>(null);
    const [editingCustomer, setEditingCustomer] = useState<FurnitureUser | null>(null);
    const [deletingCustomer, setDeletingCustomer] = useState<FurnitureUser | null>(null);
    const [form, setForm] = useState<CustomerFormState>({ name: "", phone: "", avatar: "", roleIds: [] });
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    const params = useMemo(
        () => ({
            page,
            limit: PAGE_SIZE,
            search: search.trim() || undefined,
            role: role === "all" ? undefined : role,
        }),
        [page, search, role],
    );

    const { data, isLoading, isFetching, error } = useFurnitureCustomers(params);
    const updateMutation = useUpdateFurnitureCustomer();
    const deleteMutation = useDeleteFurnitureCustomer();

    const customers = useMemo(() => data?.data ?? [], [data?.data]);
    const totalPages = Math.max(1, data?.meta.totalPages ?? 1);

    const availableRoles = useMemo(() => {
        const map = new Map<number, string>();
        for (const preset of DEFAULT_ROLE_PRESETS) map.set(preset.id, preset.name);
        for (const c of customers) {
            for (const r of c.roles ?? []) {
                map.set(r.id, r.name);
            }
        }
        return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
    }, [customers]);

    const customerName = (customer: FurnitureUser) => customer.name?.trim() || customer.email;

    const openEdit = (customer: FurnitureUser) => {
        setEditingCustomer(customer);
        setForm({
            name: customer.name ?? "",
            phone: customer.phone ?? "",
            avatar: customer.avatar ?? "",
            roleIds: (customer.roles ?? []).map((r) => r.id),
        });
        setFormError(null);
    };

    const toggleRoleId = (roleId: number) => {
        setForm((current) => ({
            ...current,
            roleIds: current.roleIds.includes(roleId)
                ? current.roleIds.filter((id) => id !== roleId)
                : [...current.roleIds, roleId],
        }));
    };

    const handleSubmit = async () => {
        if (!editingCustomer) return;
        setFormError(null);
        try {
            await updateMutation.mutateAsync({
                id: editingCustomer.id,
                data: {
                    name: form.name.trim() || undefined,
                    phone: form.phone.trim() || null,
                    avatar: form.avatar.trim() || null,
                    ...(form.roleIds.length > 0 ? { roleIds: form.roleIds } : {}),
                },
            });
            setEditingCustomer(null);
        } catch (submitError) {
            setFormError(submitError instanceof Error ? submitError.message : "Failed to update customer");
        }
    };

    const handleDelete = async () => {
        if (!deletingCustomer) return;
        try {
            await deleteMutation.mutateAsync(deletingCustomer.id);
            setDeletingCustomer(null);
        } catch {
            // mutation toast handles the error
        }
    };

    const columns: TableColumn<FurnitureUser>[] = [
        {
            key: "email",
            header: "Customer",
            render: (_, customer) => (
                <div className="flex items-center gap-3 min-w-[220px]">
                    <Avatar name={customerName(customer)} src={customer.avatar ?? undefined} size="md" />
                    <div className="min-w-0">
                        <button
                            type="button"
                            onClick={() => setDetailCustomer(customer)}
                            className="font-semibold text-slate-800 hover:text-indigo-600 transition-colors line-clamp-1 text-left"
                        >
                            {customerName(customer)}
                        </button>
                        <p className="text-xs text-slate-500">{customer.email}</p>
                    </div>
                </div>
            ),
        },
        {
            key: "phone",
            header: "Phone",
            render: (value) => <span className="text-sm text-slate-600">{String(value || "—")}</span>,
        },
        {
            key: "roles",
            header: "Roles",
            render: (_, customer) => (
                <div className="flex flex-wrap gap-1">
                    {(customer.roles ?? []).map((roleItem) => (
                        <Badge key={roleItem.id} variant={roleItem.name === "ADMIN" ? "danger" : "info"}>{roleItem.name}</Badge>
                    ))}
                    {!(customer.roles ?? []).length && <span className="text-sm text-slate-400">—</span>}
                </div>
            ),
        },
        {
            key: "createdAt",
            header: "Joined",
            render: (value) => <span className="text-xs text-slate-500">{formatDateTime(value as string)}</span>,
        },
        {
            key: "actions",
            header: "Actions",
            align: "right",
            width: "145px",
            render: (_, customer) => (
                <div className="flex justify-end gap-1.5">
                    <Button variant="outline" size="sm" icon={Edit} onClick={() => openEdit(customer)}>
                        Edit
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                        onClick={() => setDeletingCustomer(customer)}
                        aria-label="Delete customer"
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
                title="Customers"
                description="Manage customer accounts and contact information"
                icon={Users}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/customers" },
                    { label: "Customers" },
                ]}
            />

            <DataTableCard>
                <DataTableToolbar>
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex-1 min-w-[220px]">
                            <Input
                                placeholder="Search name, email, phone..."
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
                                value={role}
                                onChange={(value) => {
                                    setRole(value);
                                    setPage(1);
                                }}
                                options={roleOptions}
                                fullWidth
                            />
                        </div>
                        <p className="flex items-center text-xs font-medium text-slate-600 tabular-nums ml-auto">
                            <ShieldCheck size={15} className="mr-1.5 text-emerald-600" />
                            {isFetching ? "Updating..." : `${data?.meta.total ?? 0} customers`}
                        </p>
                    </div>
                </DataTableToolbar>

                {error ? (
                    <div className="m-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                        Failed to load customers: {error instanceof Error ? error.message : "Unknown error"}
                    </div>
                ) : (
                    <>
                        <Table
                            columns={columns}
                            data={customers}
                            keyExtractor={(customer) => customer.id}
                            loading={isLoading}
                            emptyMessage="No customers found"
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

            <Modal
                isOpen={Boolean(editingCustomer)}
                onClose={() => setEditingCustomer(null)}
                title="Edit Customer"
                footer={
                    <div className="flex justify-end gap-3">
                        <Button variant="outline" onClick={() => setEditingCustomer(null)}>Cancel</Button>
                        <Button onClick={handleSubmit} isLoading={updateMutation.isPending}>Save changes</Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    {formError && <div className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">{formError}</div>}
                    <Input label="Name" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} fullWidth />
                    <Input label="Phone" value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} fullWidth />
                    <div className="space-y-2">
                        <div className="flex items-end gap-3">
                            <Avatar
                                name={form.name || editingCustomer?.email || "Customer"}
                                src={form.avatar || undefined}
                                size="md"
                            />
                            <div className="flex-1">
                                <Input label="Avatar URL" value={form.avatar} onChange={(event) => setForm((current) => ({ ...current, avatar: event.target.value }))} fullWidth />
                            </div>
                        </div>
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
                            <span>{uploadingAvatar ? "Uploading..." : "Upload Avatar"}</span>
                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                disabled={uploadingAvatar}
                                onChange={async (e) => {
                                    const f = e.target.files?.[0];
                                    if (!f) return;
                                    setUploadingAvatar(true);
                                    try {
                                        const res = await furnitureApi.media.upload(f, "avatars");
                                        if (res.data?.url) setForm((c) => ({ ...c, avatar: res.data.url }));
                                    } catch (err) {
                                        toast.error(err instanceof Error ? err.message : "Failed to upload avatar");
                                    } finally {
                                        setUploadingAvatar(false);
                                    }
                                }}
                            />
                        </label>
                    </div>
                    <div className="space-y-2">
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                            Roles
                        </label>
                        <div className="flex flex-wrap gap-2">
                            {availableRoles.map((roleOpt) => {
                                const checked = form.roleIds.includes(roleOpt.id);
                                return (
                                    <button
                                        key={roleOpt.id}
                                        type="button"
                                        onClick={() => toggleRoleId(roleOpt.id)}
                                        className={cn(
                                            "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all",
                                            checked
                                                ? "border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-500/15"
                                                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                        )}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            readOnly
                                            className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 pointer-events-none"
                                        />
                                        <span>{roleOpt.name}</span>
                                        <span className="text-[10px] opacity-60">#{roleOpt.id}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                    <Input label="Email" value={editingCustomer?.email ?? ""} disabled fullWidth />
                </div>
            </Modal>

            <ConfirmDeleteModal
                isOpen={Boolean(deletingCustomer)}
                onClose={() => setDeletingCustomer(null)}
                onConfirm={handleDelete}
                title="Delete Customer"
                itemName={deletingCustomer ? customerName(deletingCustomer) : undefined}
                isLoading={deleteMutation.isPending}
            />

            <AnimatePresence>
                {detailCustomer && (
                    <>
                        <motion.div
                            key="customer-drawer-backdrop"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setDetailCustomer(null)}
                            className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs"
                        />
                        <motion.aside
                            key="customer-drawer-panel"
                            variants={slideInRight}
                            initial="initial"
                            animate="animate"
                            exit="exit"
                            className="fixed right-0 top-0 z-50 h-full w-full max-w-md bg-white border-l border-slate-200 shadow-2xl flex flex-col"
                        >
                            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                                <h3 className="text-sm font-bold text-slate-900">Customer Details</h3>
                                <button
                                    type="button"
                                    onClick={() => setDetailCustomer(null)}
                                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                                <div className="flex items-center gap-4">
                                    <Avatar
                                        name={customerName(detailCustomer)}
                                        src={detailCustomer.avatar ?? undefined}
                                        size="lg"
                                    />
                                    <div className="min-w-0">
                                        <h4 className="text-base font-bold text-slate-900 truncate">
                                            {customerName(detailCustomer)}
                                        </h4>
                                        <p className="text-xs text-slate-500 truncate">{detailCustomer.email}</p>
                                    </div>
                                </div>
                                <div className="space-y-3 rounded-xl border border-slate-300 bg-slate-50/50 p-4 text-xs">
                                    <div className="flex items-center justify-between">
                                        <span className="flex items-center gap-2 text-slate-500"><Mail size={14} /> Email</span>
                                        <span className="font-semibold text-slate-800">{detailCustomer.email}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="flex items-center gap-2 text-slate-500"><Phone size={14} /> Phone</span>
                                        <span className="font-semibold text-slate-800">{detailCustomer.phone || "—"}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="flex items-center gap-2 text-slate-500"><Calendar size={14} /> Joined</span>
                                        <span className="font-semibold text-slate-800 tabular-nums">{formatDateTime(detailCustomer.createdAt)}</span>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Assigned Roles</p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {(detailCustomer.roles ?? []).map((r) => (
                                            <Badge key={r.id} variant={r.name === "ADMIN" ? "danger" : "info"}>
                                                {r.name}
                                            </Badge>
                                        ))}
                                        {!(detailCustomer.roles ?? []).length && (
                                            <span className="text-xs text-slate-400">No roles assigned</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="border-t border-slate-200 px-6 py-4 flex items-center justify-end gap-2 bg-slate-50/60">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    icon={Edit}
                                    onClick={() => {
                                        const c = detailCustomer;
                                        setDetailCustomer(null);
                                        openEdit(c);
                                    }}
                                >
                                    Edit
                                </Button>
                                <Button
                                    variant="danger"
                                    size="sm"
                                    icon={Trash2}
                                    onClick={() => {
                                        const c = detailCustomer;
                                        setDetailCustomer(null);
                                        setDeletingCustomer(c);
                                    }}
                                >
                                    Delete
                                </Button>
                            </div>
                        </motion.aside>
                    </>
                )}
            </AnimatePresence>
        </PageWrapper>
    );
}

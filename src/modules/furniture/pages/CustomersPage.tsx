"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import {
    Avatar,
    Badge,
    Button,
    Card,
    CardBody,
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
import { Edit, Search, ShieldCheck, Trash2, Users } from "lucide-react";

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
    roleIdsText: string;
}

export default function FurnitureCustomersPage() {
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [role, setRole] = useState("USER");
    const [editingCustomer, setEditingCustomer] = useState<FurnitureUser | null>(null);
    const [deletingCustomer, setDeletingCustomer] = useState<FurnitureUser | null>(null);
    const [form, setForm] = useState<CustomerFormState>({ name: "", phone: "", avatar: "", roleIdsText: "" });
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

    const customers = data?.data ?? [];
    const totalPages = Math.max(1, data?.meta.totalPages ?? 1);

    const customerName = (customer: FurnitureUser) => customer.name?.trim() || customer.email;

    const openEdit = (customer: FurnitureUser) => {
        setEditingCustomer(customer);
        setForm({
            name: customer.name ?? "",
            phone: customer.phone ?? "",
            avatar: customer.avatar ?? "",
            roleIdsText: (customer.roles ?? []).map((r) => r.id).join(", "),
        });
        setFormError(null);
    };

    const handleSubmit = async () => {
        if (!editingCustomer) return;
        setFormError(null);
        const parsedRoleIds = form.roleIdsText
            .split(",")
            .map((v) => Number(v.trim()))
            .filter((n) => Number.isInteger(n) && n > 0);
        try {
            await updateMutation.mutateAsync({
                id: editingCustomer.id,
                data: {
                    name: form.name.trim() || undefined,
                    phone: form.phone.trim() || null,
                    avatar: form.avatar.trim() || null,
                    ...(parsedRoleIds.length > 0 ? { roleIds: parsedRoleIds } : {}),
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
                        <p className="font-semibold text-slate-800 line-clamp-1">{customerName(customer)}</p>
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
            header: "",
            width: "110px",
            render: (_, customer) => (
                <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(customer)} aria-label="Edit customer">
                        <Edit size={16} />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:text-red-600 hover:bg-red-50"
                        onClick={() => setDeletingCustomer(customer)}
                        aria-label="Delete customer"
                    >
                        <Trash2 size={16} />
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

            <Card>
                <CardBody className="space-y-4">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                        <Input placeholder="Search name, email, phone..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} leftIcon={Search} fullWidth />
                        <Select value={role} onChange={(value) => { setRole(value); setPage(1); }} options={roleOptions} fullWidth />
                        <p className="flex items-center text-sm text-slate-500 md:justify-end">
                            <ShieldCheck size={16} className="mr-2 text-emerald-600" />
                            {isFetching ? "Updating..." : `${data?.meta.total ?? 0} customers`}
                        </p>
                    </div>

                    {error ? (
                        <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
                            Failed to load customers: {error instanceof Error ? error.message : "Unknown error"}
                        </div>
                    ) : (
                        <>
                            <Table columns={columns} data={customers} keyExtractor={(customer) => customer.id} loading={isLoading} emptyMessage="No customers found" striped />
                            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} totalItems={data?.meta.total} itemsPerPage={PAGE_SIZE} />
                        </>
                    )}
                </CardBody>
            </Card>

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
                        <Input label="Avatar URL" value={form.avatar} onChange={(event) => setForm((current) => ({ ...current, avatar: event.target.value }))} fullWidth />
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
                    <Input
                        label="Role IDs (comma-separated, e.g. 1, 2)"
                        value={form.roleIdsText}
                        onChange={(event) => setForm((current) => ({ ...current, roleIdsText: event.target.value }))}
                        fullWidth
                    />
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
        </PageWrapper>
    );
}

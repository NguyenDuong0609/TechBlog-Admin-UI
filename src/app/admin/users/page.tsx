"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useAuthStore } from "@/store/auth.store";

const FurnitureCustomersPage = dynamic(
    () => import("@/modules/furniture/pages/CustomersPage"),
);
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import {
    Button,
    DataTableCard,
    DataTableFooter,
    DataTableToolbar,
    Input,
    Badge,
    Avatar,
    Table,
    Pagination,
    Select,
    Modal,
    type TableColumn,
} from "@/components/ui";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { formatDate } from "@/lib/utils";
import { Users, Plus, Search, Edit, Trash2, Loader2, Lock, Unlock, AlertCircle, Upload, X, Mail, Calendar, Shield } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { slideInRight } from "@/motion/variants";
import { usersApi } from "@/modules/techblog/users/api";
import { toast } from "@/lib/toast";
import {
    usePaginatedUserList,
    useCreateUser,
    useUpdateUser,
    useUpdateUserRole,
    useUpdateUserStatus,
    useDeleteUser,
} from "@/modules/techblog/users/hooks/useUsers";
import { getUserFullName, getUserRoleName, type User, type UserRoleName } from "@/types/api";

const roleOptions = [
    { value: "all", label: "All Roles" },
    { value: "Admin", label: "Admin" },
    { value: "Author", label: "Author" },
    { value: "TeamLeader", label: "Team Leader" },
    { value: "User", label: "User" },
];

const editableRoleOptions = roleOptions.filter((r) => r.value !== "all");

const statusOptions = [
    { value: "all", label: "All Status" },
    { value: "active", label: "Active" },
    { value: "inactive", label: "Locked" },
];

function TechBlogUsersPage() {
    const [searchQuery, setSearchQuery] = useState("");
    const [roleFilter, setRoleFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const { data: userPage, isLoading, error } = usePaginatedUserList({
        limit: itemsPerPage,
        offset: (currentPage - 1) * itemsPerPage,
        search: searchQuery.trim() || undefined,
        role: roleFilter !== "all" ? (roleFilter as UserRoleName) : undefined,
        isActive: statusFilter === "all" ? undefined : statusFilter === "active",
    });
    const paginatedUsers = userPage?.items || [];
    const totalCount = userPage?.count || 0;
    const totalPages = Math.max(1, Math.ceil(totalCount / itemsPerPage));
    const createUserMutation = useCreateUser();
    const updateUserMutation = useUpdateUser();
    const updateUserRoleMutation = useUpdateUserRole();
    const updateUserStatusMutation = useUpdateUserStatus();
    const deleteUserMutation = useDeleteUser();

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [isStudentCardsOpen, setIsStudentCardsOpen] = useState(false);
    const [studentCardFiles, setStudentCardFiles] = useState<File[]>([]);
    const [uploadingCards, setUploadingCards] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [deletingUser, setDeletingUser] = useState<User | null>(null);
    const [detailUser, setDetailUser] = useState<User | null>(null);
    const [formError, setFormError] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        first_name: "",
        last_name: "",
        username: "",
        email: "",
        password: "",
        role: "User" as UserRoleName,
    });

    const handleOpenCreate = () => {
        setEditingUser(null);
        setFormError(null);
        setFormData({
            first_name: "",
            last_name: "",
            username: "",
            email: "",
            password: "",
            role: "User",
        });
        setIsFormOpen(true);
    };

    const handleOpenEdit = (user: User) => {
        setEditingUser(user);
        setFormError(null);
        setFormData({
            first_name: user.first_name || "",
            last_name: user.last_name || "",
            username: user.username || "",
            email: user.email,
            password: "",
            role: getUserRoleName(user.role) as UserRoleName,
        });
        setIsFormOpen(true);
    };

    const handleOpenDelete = (user: User) => {
        setDeletingUser(user);
        setIsDeleteOpen(true);
    };

    const handleSubmit = async () => {
        setFormError(null);
        try {
            if (editingUser) {
                await updateUserMutation.mutateAsync({
                    id: editingUser.id,
                    data: {
                        first_name: formData.first_name,
                        last_name: formData.last_name,
                    },
                });
                const currentRole = getUserRoleName(editingUser.role);
                if (formData.role !== currentRole) {
                    await updateUserRoleMutation.mutateAsync({
                        id: editingUser.id,
                        role: formData.role,
                    });
                }
            } else {
                const created = await createUserMutation.mutateAsync({
                    first_name: formData.first_name,
                    last_name: formData.last_name,
                    username: formData.username,
                    email: formData.email,
                    password: formData.password,
                });
                if (created?.id && formData.role !== "User") {
                    await updateUserRoleMutation.mutateAsync({
                        id: created.id,
                        role: formData.role,
                    });
                }
            }
            setIsFormOpen(false);
        } catch (err: unknown) {
            setFormError(err instanceof Error ? err.message : "Failed to save user");
        }
    };

    const handleToggleStatus = async (user: User) => {
        try {
            await updateUserStatusMutation.mutateAsync({
                id: user.id,
                isActive: !user.isActive,
            });
        } catch (err) {
            console.error("Failed to toggle user status", err);
        }
    };

    const handleDelete = async () => {
        if (!deletingUser) return;
        try {
            await deleteUserMutation.mutateAsync(deletingUser.id);
            setIsDeleteOpen(false);
            setDeletingUser(null);
        } catch (err) {
            console.error("Failed to delete user", err);
        }
    };

    const columns: TableColumn<User>[] = [
        {
            key: "first_name",
            header: "User",
            render: (_, user) => {
                const fullName = getUserFullName(user);
                return (
                    <div className="flex items-center gap-3">
                        <Avatar name={fullName} src={user.avatar} size="md" />
                        <div>
                            <button
                                type="button"
                                onClick={() => setDetailUser(user)}
                                className="font-medium text-slate-800 hover:text-indigo-600 transition-colors text-left"
                            >
                                {fullName}
                            </button>
                            <p className="text-xs text-slate-500">
                                {user.email} {user.username ? `• @${user.username}` : ""}
                            </p>
                        </div>
                    </div>
                );
            },
        },
        {
            key: "role",
            header: "Role",
            render: (_, user) => {
                const roleName = getUserRoleName(user.role);
                const variant =
                    roleName === "Admin" ? "danger" : roleName === "Author" ? "info" : "default";
                return <Badge variant={variant}>{roleName}</Badge>;
            },
        },
        {
            key: "isActive",
            header: "Status",
            render: (value) => (
                <Badge variant={value ? "success" : "danger"} dot>
                    {value ? "Active" : "Locked"}
                </Badge>
            ),
        },
        {
            key: "created_at",
            header: "Joined",
            render: (value) => (
                <span className="text-sm text-slate-500">
                    {value ? formatDate(value as string) : "—"}
                </span>
            ),
        },
        {
            key: "actions",
            header: "",
            width: "150px",
            render: (_, user) => (
                <div className="flex items-center justify-end gap-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        title={user.isActive ? "Lock account" : "Unlock account"}
                        onClick={() => handleToggleStatus(user)}
                    >
                        {user.isActive ? <><Lock size={15} /> Lock</> : <><Unlock size={15} /> Unlock</>}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(user)}>
                        <Edit size={16} /> Edit
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenDelete(user)}
                        className="text-red-500 hover:text-red-600 hover:bg-red-50"
                    >
                        <Trash2 size={16} /> Delete
                    </Button>
                </div>
            ),
        },
    ];

    if (isLoading) {
        return (
            <div className="flex bg-white h-96 items-center justify-center rounded-xl shadow-sm border border-slate-200">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                    <p className="text-sm text-slate-500 font-medium">Loading users...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-6 bg-red-50 text-red-600 rounded-xl border border-red-100">
                Error loading users: {(error as Error).message}
            </div>
        );
    }

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Users"
                description="Manage user accounts, roles, and access status"
                icon={Users}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Users" },
                ]}
                actions={
                    <div className="flex items-center gap-2">
                        <Button
                            variant="secondary"
                            icon={Upload}
                            onClick={() => {
                                setStudentCardFiles([]);
                                setIsStudentCardsOpen(true);
                            }}
                        >
                            Student Cards
                        </Button>
                        <Button icon={Plus} onClick={handleOpenCreate}>
                            Add User
                        </Button>
                    </div>
                }
            />

            <DataTableCard>
                <DataTableToolbar>
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex-1 min-w-[220px]">
                            <Input
                                placeholder="Search by name, username, or email..."
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setCurrentPage(1);
                                }}
                                leftIcon={Search}
                                fullWidth
                            />
                        </div>
                        <div className="w-auto">
                            <Select
                                options={roleOptions}
                                value={roleFilter}
                                onChange={(val) => {
                                    setRoleFilter(val);
                                    setCurrentPage(1);
                                }}
                                fullWidth
                            />
                        </div>
                        <div className="w-auto">
                            <Select
                                options={statusOptions}
                                value={statusFilter}
                                onChange={(val) => {
                                    setStatusFilter(val);
                                    setCurrentPage(1);
                                }}
                                fullWidth
                            />
                        </div>
                    </div>
                </DataTableToolbar>

                <Table
                    columns={columns}
                    data={paginatedUsers}
                    keyExtractor={(user) => user.id}
                    emptyMessage="No users found"
                />
                <DataTableFooter className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm text-gray-500 tabular-nums">
                        {(() => {
                            const from = totalCount === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
                            const to = Math.min(currentPage * itemsPerPage, totalCount);
                            return `Showing ${from} to ${to} of ${totalCount} results`;
                        })()}
                    </span>
                    {totalPages > 1 && (
                        <Pagination
                            currentPage={currentPage}
                            totalPages={totalPages}
                            onPageChange={setCurrentPage}
                            totalItems={totalCount}
                            itemsPerPage={itemsPerPage}
                        />
                    )}
                </DataTableFooter>
            </DataTableCard>

            <Modal
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                title={editingUser ? "Edit User" : "New User"}
                footer={
                    <div className="flex justify-end gap-3">
                        <Button variant="ghost" onClick={() => setIsFormOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSubmit}
                            isLoading={createUserMutation.isPending || updateUserMutation.isPending}
                        >
                            {editingUser ? "Save Changes" : "Create User"}
                        </Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    {formError && (
                        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 text-red-700 text-xs">
                            <AlertCircle size={15} />
                            <span>{formError}</span>
                        </div>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                        <Input
                            label="First Name"
                            placeholder="Jane"
                            value={formData.first_name}
                            onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                            fullWidth
                            required
                        />
                        <Input
                            label="Last Name"
                            placeholder="Smith"
                            value={formData.last_name}
                            onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                            fullWidth
                            required
                        />
                    </div>
                    {!editingUser && (
                        <>
                            <Input
                                label="Username"
                                placeholder="janesmith"
                                value={formData.username}
                                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                fullWidth
                                required
                            />
                            <Input
                                label="Email"
                                type="email"
                                placeholder="jane@example.com"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                fullWidth
                                required
                            />
                            <Input
                                label="Password"
                                type="password"
                                placeholder="Strong password (min 8 chars)"
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                fullWidth
                                required
                            />
                        </>
                    )}
                    <Select
                        label="Role"
                        options={editableRoleOptions}
                        value={formData.role}
                        onChange={(val) =>
                            setFormData({ ...formData, role: val as UserRoleName })
                        }
                        fullWidth
                    />
                </div>
            </Modal>

            <ConfirmDeleteModal
                isOpen={isDeleteOpen}
                onClose={() => setIsDeleteOpen(false)}
                onConfirm={handleDelete}
                title="Delete User"
                message={`Are you sure you want to delete "${getUserFullName(deletingUser)}"?`}
                isLoading={deleteUserMutation.isPending}
            />

            <Modal
                isOpen={isStudentCardsOpen}
                onClose={() => setIsStudentCardsOpen(false)}
                title="Upload Student Cards"
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={() => setIsStudentCardsOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            isLoading={uploadingCards}
                            disabled={studentCardFiles.length === 0}
                            onClick={async () => {
                                setUploadingCards(true);
                                try {
                                    const fd = new FormData();
                                    studentCardFiles.forEach((f) => fd.append("files", f));
                                    await usersApi.uploadStudentCards(fd);
                                    toast.success("Student cards uploaded");
                                    setIsStudentCardsOpen(false);
                                } catch (err) {
                                    toast.error(err instanceof Error ? err.message : "Failed to upload student cards");
                                } finally {
                                    setUploadingCards(false);
                                }
                            }}
                        >
                            Upload ({studentCardFiles.length})
                        </Button>
                    </div>
                }
            >
                <div className="space-y-3">
                    <p className="text-xs text-slate-500">
                        Select one or more student card images to upload via `/admin/users/student-cards`.
                    </p>
                    <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={(e) => setStudentCardFiles(Array.from(e.target.files || []))}
                        className="block w-full text-sm text-slate-600"
                    />
                </div>
            </Modal>

            <AnimatePresence>
                {detailUser && (
                    <>
                        <motion.div
                            key="user-drawer-backdrop"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setDetailUser(null)}
                            className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs"
                        />
                        <motion.aside
                            key="user-drawer-panel"
                            variants={slideInRight}
                            initial="initial"
                            animate="animate"
                            exit="exit"
                            className="fixed right-0 top-0 z-50 h-full w-full max-w-md bg-white border-l border-slate-200 shadow-2xl flex flex-col"
                        >
                            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                                <h3 className="text-sm font-bold text-slate-900">User Details</h3>
                                <button
                                    type="button"
                                    onClick={() => setDetailUser(null)}
                                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                                <div className="flex items-center gap-4">
                                    <Avatar
                                        name={getUserFullName(detailUser)}
                                        src={detailUser.avatar}
                                        size="lg"
                                    />
                                    <div className="min-w-0">
                                        <h4 className="text-base font-bold text-slate-900 truncate">
                                            {getUserFullName(detailUser)}
                                        </h4>
                                        {detailUser.username && (
                                            <p className="text-xs font-mono text-slate-500">@{detailUser.username}</p>
                                        )}
                                        <div className="mt-1.5 flex items-center gap-1.5">
                                            <Badge variant={detailUser.isActive ? "success" : "danger"} dot size="sm">
                                                {detailUser.isActive ? "Active" : "Locked"}
                                            </Badge>
                                            <Badge variant="info" size="sm">
                                                {getUserRoleName(detailUser.role)}
                                            </Badge>
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-3 rounded-xl border border-slate-300 bg-slate-50/50 p-4 text-xs">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="flex items-center gap-2 text-slate-500"><Mail size={14} /> Email</span>
                                        <span className="font-semibold text-slate-800 truncate">{detailUser.email}</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="flex items-center gap-2 text-slate-500"><Shield size={14} /> Role</span>
                                        <span className="font-semibold text-slate-800">{getUserRoleName(detailUser.role)}</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="flex items-center gap-2 text-slate-500"><Calendar size={14} /> Joined</span>
                                        <span className="font-semibold text-slate-800 tabular-nums">
                                            {detailUser.created_at ? formatDate(detailUser.created_at) : "—"}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="border-t border-slate-200 px-6 py-4 flex items-center justify-end gap-2 bg-slate-50/60">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    icon={detailUser.isActive ? Lock : Unlock}
                                    onClick={async () => {
                                        await handleToggleStatus(detailUser);
                                        setDetailUser((prev) => prev ? { ...prev, isActive: !prev.isActive } : null);
                                    }}
                                >
                                    {detailUser.isActive ? "Lock" : "Unlock"}
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    icon={Edit}
                                    onClick={() => {
                                        const u = detailUser;
                                        setDetailUser(null);
                                        handleOpenEdit(u);
                                    }}
                                >
                                    Edit
                                </Button>
                                <Button
                                    variant="danger"
                                    size="sm"
                                    icon={Trash2}
                                    onClick={() => {
                                        const u = detailUser;
                                        setDetailUser(null);
                                        handleOpenDelete(u);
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

export default function UsersPage() {
    const projectId = useAuthStore((s) => s.projectId);
    return projectId === "furniture" ? <FurnitureCustomersPage /> : <TechBlogUsersPage />;
}

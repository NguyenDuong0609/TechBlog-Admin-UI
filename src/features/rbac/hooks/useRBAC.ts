"use client";


import { projectQueryKey } from "@/lib/query-keys";
import { useState, useMemo, useCallback, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Role, Toast, RoleFormData, PermissionChange, User as RbacUser, ActivityLog, PermissionGroup } from "../types";
import { rbacApi } from "@/lib/api/rbac.api";
import { usersApi } from "@/modules/techblog/users/api";
import { getUserFullName, getUserRoleName, type UserRoleName } from "@/types/api";

let toastCounter = 0;

const EMPTY_ROLE: Role = {
    id: "",
    name: "Loading...",
    description: "",
    isSystem: false,
    color: "default",
    status: "active",
    permissions: {},
    userCount: 0,
};

export function useRBAC() {
    const queryClient = useQueryClient();

    const { data: permissionsList = [] } = useQuery({
        queryKey: projectQueryKey(["rbac", "permissions"]),
        queryFn: async () => (await rbacApi.getPermissions()).data || [],
    });

    const { data: rawRoles = [] } = useQuery({
        queryKey: projectQueryKey(["rbac", "roles"]),
        queryFn: async () => (await rbacApi.getRolePermissions()).data || [],
    });

    const { data: rawUsers = [] } = useQuery({
        queryKey: projectQueryKey(["rbac", "users"]),
        queryFn: async () => (await usersApi.getAll({ limit: 100 })).data?.items || [],
    });

    const { data: rawAuditEvents = [] } = useQuery({
        queryKey: projectQueryKey(["rbac", "audit"]),
        queryFn: async () => {
            const res = await rbacApi.getAuditEvents({ eventType: "security", limit: 50 });
            const d = res.data;
            return Array.isArray(d) ? d : d?.items || [];
        },
    });

    const users: RbacUser[] = useMemo(
        () =>
            rawUsers.map((u) => {
                const roleName = getUserRoleName(u.role);
                const matchedRole = rawRoles.find((r) => (r.role || r.name) === roleName);
                return {
                    id: u.id,
                    name: getUserFullName(u),
                    email: u.email,
                    roleId: matchedRole?.id || roleName,
                    avatar: u.avatar,
                    assignedDate: u.created_at,
                };
            }),
        [rawUsers, rawRoles]
    );

    const roles: Role[] = useMemo(
        () =>
            rawRoles.map((r) => {
                const name = r.role || r.name || "Role";
                const permsMap: Record<string, boolean> = {};
                (r.permissions || []).forEach((p) => {
                    permsMap[p.code] = true;
                });
                const count = users.filter((u) => u.roleId === r.id).length;
                return {
                    id: r.id,
                    name,
                    description: r.description || `${name} role`,
                    isSystem: name === "Admin",
                    color: name === "Admin" ? "danger" : name === "Author" ? "info" : "default",
                    status: "active",
                    permissions: permsMap,
                    userCount: count,
                };
            }),
        [rawRoles, users]
    );

    const permissionGroups: PermissionGroup[] = useMemo(() => {
        const grouped = new Map<string, PermissionGroup>();
        permissionsList.forEach((p) => {
            const prefix = p.code.split(":")[0] || "general";
            const groupName = prefix.charAt(0).toUpperCase() + prefix.slice(1).replace(/-/g, " ");
            if (!grouped.has(groupName)) {
                grouped.set(groupName, { groupName, icon: "FileText", items: [] });
            }
            grouped.get(groupName)!.items.push({
                id: p.code,
                label: p.code,
                description: p.description || p.code,
                critical: p.code.includes("delete") || p.code.includes("manage"),
            });
        });
        return Array.from(grouped.values());
    }, [permissionsList]);

    const logs: ActivityLog[] = useMemo(
        () =>
            rawAuditEvents.map((ev) => ({
                id: ev.id,
                action: ev.action,
                roleId: ev.resourceId || "",
                performedBy: ev.actorUserId || "System",
                timestamp: ev.created_at,
                details: ev.metadata ? JSON.stringify(ev.metadata) : undefined,
            })),
        [rawAuditEvents]
    );

    const [selectedRoleId, setSelectedRoleId] = useState<string>("");
    const [activePermissions, setActivePermissions] = useState<Record<string, boolean>>({});
    const [activeTab, setActiveTab] = useState<"permissions" | "users" | "logs">("permissions");
    const [searchQuery, setSearchQuery] = useState("");
    const [toasts, setToasts] = useState<Toast[]>([]);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
    const [isCriticalModalOpen, setIsCriticalModalOpen] = useState(false);
    const [isBulkAssignOpen, setIsBulkAssignOpen] = useState(false);
    const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
    const [deletingRoleId, setDeletingRoleId] = useState<string | null>(null);
    const [pendingCriticalPermission, setPendingCriticalPermission] = useState<string | null>(null);

    useEffect(() => {
        if (roles.length > 0 && !roles.some((r) => r.id === selectedRoleId)) {
            setSelectedRoleId(roles[0].id);
        }
    }, [roles, selectedRoleId]);

    const activeRole = useMemo(
        () => roles.find((r) => r.id === selectedRoleId) || roles[0] || EMPTY_ROLE,
        [roles, selectedRoleId]
    );
    const editingRole = useMemo(
        () => (editingRoleId ? roles.find((r) => r.id === editingRoleId) ?? null : null),
        [roles, editingRoleId]
    );
    const deletingRole = useMemo(
        () => (deletingRoleId ? roles.find((r) => r.id === deletingRoleId) ?? null : null),
        [roles, deletingRoleId]
    );

    const filteredRoles = useMemo(
        () =>
            roles.filter(
                (r) =>
                    r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    r.description.toLowerCase().includes(searchQuery.toLowerCase())
            ),
        [roles, searchQuery]
    );

    const isDirty = useMemo(
        () => JSON.stringify(activePermissions) !== JSON.stringify(activeRole.permissions),
        [activePermissions, activeRole.permissions]
    );

    const usersForRole = useCallback(
        (roleId: string) => users.filter((u) => u.roleId === roleId),
        [users]
    );

    const logsForRole = useCallback(
        (roleId: string) => logs.filter((l) => !l.roleId || l.roleId === roleId),
        [logs]
    );

    const affectedUsersCount = useMemo(
        () => (deletingRoleId ? users.filter((u) => u.roleId === deletingRoleId).length : 0),
        [deletingRoleId, users]
    );

    const permissionChanges = useMemo<PermissionChange[]>(() => {
        const changes: PermissionChange[] = [];
        const allItems = permissionGroups.flatMap((g) => g.items);
        for (const item of allItems) {
            const from = activeRole.permissions[item.id] ?? false;
            const to = activePermissions[item.id] ?? false;
            if (from !== to) {
                changes.push({ id: item.id, label: item.label, from, to });
            }
        }
        return changes;
    }, [activeRole.permissions, activePermissions, permissionGroups]);

    useEffect(() => {
        setActivePermissions({ ...activeRole.permissions });
    }, [selectedRoleId, activeRole.permissions]);

    const addToast = useCallback((type: Toast["type"], title: string, message?: string) => {
        const id = `toast-${++toastCounter}`;
        setToasts((prev) => [...prev, { id, type, title, message, duration: 4000 }]);
    }, []);

    const removeToast = useCallback((id: string) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const handleTogglePermission = useCallback((permissionId: string) => {
        setActivePermissions((prev) => ({
            ...prev,
            [permissionId]: !prev[permissionId],
        }));
    }, []);

    const confirmCriticalPermission = useCallback(() => {
        if (!pendingCriticalPermission) return;
        setActivePermissions((prev) => ({ ...prev, [pendingCriticalPermission]: false }));
        setPendingCriticalPermission(null);
        setIsCriticalModalOpen(false);
    }, [pendingCriticalPermission]);

    const cancelCriticalPermission = useCallback(() => {
        setPendingCriticalPermission(null);
        setIsCriticalModalOpen(false);
    }, []);

    const handleToggleGroup = useCallback((groupItems: { id: string }[]) => {
        setActivePermissions((prev) => {
            const someDisabled = groupItems.some((i) => !prev[i.id]);
            const next = { ...prev };
            groupItems.forEach((i) => {
                next[i.id] = someDisabled;
            });
            return next;
        });
    }, []);

    const handleSaveChanges = useCallback(async () => {
        if (!activeRole.id) return;
        setIsSaving(true);
        try {
            const enabledCodes = Object.entries(activePermissions)
                .filter(([, enabled]) => enabled)
                .map(([code]) => code);
            await rbacApi.replaceRolePermissions(activeRole.id, enabledCodes);
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["rbac"]) });
            addToast("success", "Permissions saved", `Updated permissions for ${activeRole.name}`);
        } catch (err: unknown) {
            addToast("error", "Save failed", err instanceof Error ? err.message : "Failed to save permissions");
        } finally {
            setIsSaving(false);
        }
    }, [activeRole.id, activeRole.name, activePermissions, queryClient, addToast]);

    const handleSaveWithPreview = useCallback(() => {
        if (permissionChanges.length > 0) {
            setIsPreviewModalOpen(true);
        } else {
            handleSaveChanges();
        }
    }, [permissionChanges.length, handleSaveChanges]);

    const confirmSaveFromPreview = useCallback(() => {
        setIsPreviewModalOpen(false);
        handleSaveChanges();
    }, [handleSaveChanges]);

    const handleCancelChanges = useCallback(() => {
        setActivePermissions({ ...activeRole.permissions });
        addToast("info", "Changes discarded");
    }, [activeRole.permissions, addToast]);

    const handleCreateRole = useCallback(
        async (data: RoleFormData) => {
            try {
                const res = await rbacApi.createRole({
                    name: data.name,
                    description: data.description,
                });
                const created = res.data;
                const enabledCodes = Object.entries(data.permissions || {})
                    .filter(([, enabled]) => enabled)
                    .map(([code]) => code);
                if (created?.id && enabledCodes.length > 0) {
                    await rbacApi.replaceRolePermissions(created.id, enabledCodes);
                }
                await queryClient.invalidateQueries({ queryKey: projectQueryKey(["rbac"]) });
                if (created?.id) setSelectedRoleId(created.id);
                addToast("success", "Role created", `Created role "${data.name}"`);
            } catch (err: unknown) {
                addToast("error", "Create failed", err instanceof Error ? err.message : "Failed to create role");
            }
        },
        [queryClient, addToast]
    );

    const handleUpdateRole = useCallback(
        async (data: RoleFormData) => {
            if (!editingRoleId) return;
            try {
                await rbacApi.updateRole(editingRoleId, {
                    name: data.name,
                    description: data.description,
                });
                await queryClient.invalidateQueries({ queryKey: projectQueryKey(["rbac"]) });
                addToast("success", "Role updated", `Updated role "${data.name}"`);
            } catch (err: unknown) {
                addToast("error", "Update failed", err instanceof Error ? err.message : "Failed to update role");
            }
        },
        [editingRoleId, queryClient, addToast]
    );

    const handleDeleteRole = useCallback(async () => {
        if (!deletingRoleId) return;
        setIsDeleting(true);
        try {
            await rbacApi.deleteRole(deletingRoleId);
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["rbac"]) });
            setIsDeleteModalOpen(false);
            setDeletingRoleId(null);
            addToast("success", "Role deleted");
        } catch (err: unknown) {
            addToast("error", "Delete failed", err instanceof Error ? err.message : "Failed to delete role");
        } finally {
            setIsDeleting(false);
        }
    }, [deletingRoleId, queryClient, addToast]);

    const handleAssignUsers = useCallback(
        async (userIds: string[]) => {
            if (!activeRole.name) return;
            try {
                await Promise.all(
                    userIds.map((id) => usersApi.updateRole(id, activeRole.name as UserRoleName))
                );
                await queryClient.invalidateQueries({ queryKey: projectQueryKey(["rbac"]) });
                await queryClient.invalidateQueries({ queryKey: projectQueryKey(["users"]) });
                addToast("success", "Users assigned", `${userIds.length} user(s) assigned to ${activeRole.name}`);
            } catch (err: unknown) {
                addToast("error", "Assignment failed", err instanceof Error ? err.message : "Failed to assign users");
            }
        },
        [activeRole.name, queryClient, addToast]
    );

    const handleDuplicateRole = useCallback(
        (roleId: string) => {
            const role = roles.find((r) => r.id === roleId);
            if (!role) return;
            handleCreateRole({
                name: `${role.name} Copy`,
                description: role.description,
                cloneFrom: role.id,
                permissions: role.permissions,
            });
        },
        [roles, handleCreateRole]
    );

    const handleSelectRole = useCallback((roleId: string) => {
        setSelectedRoleId(roleId);
    }, []);

    const openEditModal = useCallback((roleId: string) => {
        setEditingRoleId(roleId);
        setIsEditModalOpen(true);
    }, []);

    const openDeleteModal = useCallback((roleId: string) => {
        setDeletingRoleId(roleId);
        setIsDeleteModalOpen(true);
    }, []);

    const handleExportRoles = useCallback(() => {
        const blob = new Blob([JSON.stringify(roles, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `rbac-roles-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        addToast("success", "Roles exported");
    }, [roles, addToast]);

    const handleImportRoles = useCallback(() => {
        addToast("info", "Import not supported", "Manage roles directly via the API.");
    }, [addToast]);

    return {
        roles,
        users,
        permissionGroups,
        selectedRoleId,
        setSelectedRoleId,
        activeRole,
        editingRole,
        deletingRole,
        filteredRoles,
        activePermissions,
        activeTab,
        setActiveTab,
        searchQuery,
        setSearchQuery,
        isDirty,
        isSaving,
        isDeleting,
        toasts,
        addToast,
        removeToast,
        usersForRole,
        logsForRole,
        affectedUsersCount,
        permissionChanges,
        isCreateModalOpen,
        setIsCreateModalOpen,
        isEditModalOpen,
        setIsEditModalOpen,
        isDeleteModalOpen,
        setIsDeleteModalOpen,
        isPreviewModalOpen,
        setIsPreviewModalOpen,
        isCriticalModalOpen,
        isBulkAssignOpen,
        setIsBulkAssignOpen,
        editingRoleId,
        setEditingRoleId,
        deletingRoleId,
        setDeletingRoleId,
        pendingCriticalPermission,
        handleTogglePermission,
        confirmCriticalPermission,
        cancelCriticalPermission,
        handleToggleGroup,
        handleSaveChanges,
        handleSaveWithPreview,
        confirmSaveFromPreview,
        handleCancelChanges,
        handleCreateRole,
        handleUpdateRole,
        handleDeleteRole,
        handleAssignUsers,
        handleDuplicateRole,
        handleSelectRole,
        openEditModal,
        openDeleteModal,
        handleExportRoles,
        handleImportRoles,
    };
}

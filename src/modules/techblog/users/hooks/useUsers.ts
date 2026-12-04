import { projectQueryKey } from "@/lib/query-keys";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
    usersApi,
    type CreateUserPayload,
    type QueryUsersParams,
    type UpdateUserPayload,
} from "@/modules/techblog/users/api";
import { useAuthStore } from "@/store/auth.store";
import { getUserRoleName, type FindAllResponse, type User, type UserRoleName } from "@/types/api";
import { toast } from "@/lib/toast";

const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

export function useUserList(params?: QueryUsersParams) {
    const user = useAuthStore((s) => s.user);
    const isAdmin = getUserRoleName(user?.role) === "Admin";

    return useQuery<User[]>({
        queryKey: projectQueryKey(["users", params]),
        queryFn: async () => {
            const response = await usersApi.getAll(params);
            return response.data?.items || [];
        },
        enabled: isAdmin,
    });
}

export function usePaginatedUserList(params?: QueryUsersParams) {
    const user = useAuthStore((s) => s.user);
    const isAdmin = getUserRoleName(user?.role) === "Admin";

    return useQuery<FindAllResponse<User>>({
        queryKey: projectQueryKey(["users", "paginated", params]),
        queryFn: async () => {
            const response = await usersApi.getAll(params);
            return response.data || { items: [], count: 0 };
        },
        placeholderData: keepPreviousData,
        enabled: isAdmin,
    });
}

export function useUserDetail(id: string) {
    return useQuery<User>({
        queryKey: projectQueryKey(["users", id]),
        queryFn: async () => {
            const response = await usersApi.getById(id);
            return response.data;
        },
        enabled: !!id,
    });
}

export function useCreateUser() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (data: CreateUserPayload) => {
            const response = await usersApi.create(data);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["users"]) });
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["dashboard"]) });
            toast.success("User created successfully");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to create user")),
    });
}

export function useUpdateUser() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, data }: { id: string; data: UpdateUserPayload }) => {
            const response = await usersApi.update(id, data);
            return response.data;
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["users"]) });
            if (data?.id) {
                queryClient.invalidateQueries({ queryKey: projectQueryKey(["users", data.id]) });
            }
            toast.success("User updated successfully");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to update user")),
    });
}

export function useUpdateUserRole() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, role }: { id: string; role: UserRoleName }) => {
            const response = await usersApi.updateRole(id, role);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["users"]) });
            toast.success("User role updated");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to update user role")),
    });
}

export function useUpdateUserStatus() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
            const response = await usersApi.updateStatus(id, isActive);
            return response.data;
        },
        onSuccess: (_, vars) => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["users"]) });
            toast.success(vars.isActive ? "User account unlocked" : "User account locked");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to update user status")),
    });
}

export function useDeleteUser() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            await usersApi.delete(id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["users"]) });
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["dashboard"]) });
            toast.success("User deleted");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to delete user")),
    });
}

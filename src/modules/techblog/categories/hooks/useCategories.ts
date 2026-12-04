import { projectQueryKey } from "@/lib/query-keys";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
    categoriesApi,
    type CreateCategoryPayload,
    type UpdateCategoryPayload,
} from "@/modules/techblog/categories/api";
import type { Category } from "@/types/api";
import { toast } from "@/lib/toast";

const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

export function useCategoryList() {
    return useQuery<Category[]>({
        queryKey: projectQueryKey(["categories"]),
        queryFn: async () => {
            const response = await categoriesApi.getAll();
            return response.data?.items || [];
        },
    });
}

export function useCategoryDetail(id: string) {
    return useQuery<Category>({
        queryKey: projectQueryKey(["categories", id]),
        queryFn: async () => {
            const response = await categoriesApi.getById(id);
            return response.data;
        },
        enabled: !!id,
    });
}

export function useCreateCategory() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (data: CreateCategoryPayload) => {
            const response = await categoriesApi.create(data);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["categories"]) });
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["dashboard"]) });
            toast.success("Category created");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to create category")),
    });
}

export function useUpdateCategory() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, data }: { id: string; data: UpdateCategoryPayload }) => {
            const response = await categoriesApi.update(id, data);
            return response.data;
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["categories"]) });
            if (data?.id) {
                queryClient.invalidateQueries({ queryKey: projectQueryKey(["categories", data.id]) });
            }
            toast.success("Category updated");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to update category")),
    });
}

export function useDeleteCategory() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            await categoriesApi.delete(id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["categories"]) });
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["dashboard"]) });
            toast.success("Category deleted");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to delete category")),
    });
}

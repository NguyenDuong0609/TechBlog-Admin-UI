import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
    tagsApi,
    type CreateTagPayload,
    type UpdateTagPayload,
} from "@/lib/api/tags.api";
import type { Tag } from "@/types/api";
import { toast } from "@/lib/toast";

const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

export function useTagList() {
    return useQuery<Tag[]>({
        queryKey: ["tags"],
        queryFn: async () => {
            const response = await tagsApi.getAll();
            return response.data?.items || [];
        },
    });
}

export function useTagDetail(id: string) {
    return useQuery<Tag>({
        queryKey: ["tags", id],
        queryFn: async () => {
            const response = await tagsApi.getById(id);
            return response.data;
        },
        enabled: !!id,
    });
}

export function useCreateTag() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (data: CreateTagPayload) => {
            const response = await tagsApi.create(data);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["tags"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            toast.success("Tag created");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to create tag")),
    });
}

export function useUpdateTag() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, data }: { id: string; data: UpdateTagPayload }) => {
            const response = await tagsApi.update(id, data);
            return response.data;
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ["tags"] });
            if (data?.id) {
                queryClient.invalidateQueries({ queryKey: ["tags", data.id] });
            }
            toast.success("Tag updated");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to update tag")),
    });
}

export function useDeleteTag() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            await tagsApi.delete(id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["tags"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            toast.success("Tag deleted");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to delete tag")),
    });
}

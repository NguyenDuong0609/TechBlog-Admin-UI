import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
    postsApi,
    type CreatePostPayload,
    type QueryPostsParams,
    type UpdatePostPayload,
} from "@/lib/api/posts.api";
import { useAuthStore } from "@/store/auth.store";
import { getUserRoleName, type FindAllResponse, type Post } from "@/types/api";
import { toast } from "@/lib/toast";

const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

export function usePostList(params?: QueryPostsParams) {
    const user = useAuthStore((s) => s.user);
    const roleName = getUserRoleName(user?.role);
    const isAdmin = roleName === "Admin";

    return useQuery<Post[]>({
        queryKey: ["posts", isAdmin ? "admin" : "my", params],
        queryFn: async () => {
            const response = isAdmin
                ? await postsApi.getAllAdmin(params)
                : await postsApi.getMyPosts(params);
            return response.data?.items || [];
        },
        enabled: !!user,
    });
}

export function usePaginatedPostList(params?: QueryPostsParams, enabled = true) {
    const user = useAuthStore((s) => s.user);
    const roleName = getUserRoleName(user?.role);
    const isAdmin = roleName === "Admin";

    return useQuery<FindAllResponse<Post>>({
        queryKey: ["posts", "paginated", isAdmin ? "admin" : "my", params],
        queryFn: async () => {
            const response = isAdmin
                ? await postsApi.getAllAdmin(params)
                : await postsApi.getMyPosts(params);
            return response.data || { items: [], count: 0 };
        },
        placeholderData: keepPreviousData,
        enabled: !!user && enabled,
    });
}

export function usePostDetail(id: string) {
    const user = useAuthStore((s) => s.user);
    const roleName = getUserRoleName(user?.role);
    const isAdmin = roleName === "Admin";

    return useQuery<Post>({
        queryKey: ["posts", id],
        queryFn: async () => {
            try {
                const response = await postsApi.getById(id);
                return response.data;
            } catch {
                try {
                    const myRes = await postsApi.getMyPostById(id);
                    return myRes.data;
                } catch {
                    if (isAdmin) {
                        const adminRes = await postsApi.getAllAdmin({ limit: 100, offset: 0 });
                        const found = adminRes.data?.items?.find((p) => p.id === id);
                        if (found) return found;
                    }
                    throw new Error("Post not found");
                }
            }
        },
        enabled: !!id,
    });
}

export function useCreatePost() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (data: CreatePostPayload) => {
            const response = await postsApi.create(data);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["posts"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            toast.success("Post created successfully");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to create post")),
    });
}

export function useUpdatePost() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, data }: { id: string; data: UpdatePostPayload }) => {
            const response = await postsApi.update(id, data);
            return response.data;
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ["posts"] });
            if (data?.id) {
                queryClient.invalidateQueries({ queryKey: ["posts", data.id] });
            }
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            toast.success("Post updated successfully");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to update post")),
    });
}

export function useDeletePost() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            await postsApi.delete(id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["posts"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            toast.success("Post deleted");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to delete post")),
    });
}

export function useSubmitPost() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            const response = await postsApi.submit(id);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["posts"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            toast.success("Post submitted for review");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to submit post")),
    });
}

export function usePublishPost() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            const response = await postsApi.publish(id);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["posts"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            toast.success("Post published");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to publish post")),
    });
}

export function useArchivePost() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            const response = await postsApi.archive(id);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["posts"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            toast.success("Post archived");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to archive post")),
    });
}

export function useApprovePost() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            const response = await postsApi.approve(id);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["posts"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            toast.success("Post approved & published");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to approve post")),
    });
}

export function useRejectPost() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
            const response = await postsApi.reject(id, reason);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["posts"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            toast.info("Post rejected and returned to author");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to reject post")),
    });
}

import { projectQueryKey } from "@/lib/query-keys";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
    postsApi,
    type CreatePostPayload,
    type QueryPostsParams,
    type UpdatePostPayload,
} from "@/modules/techblog/posts/api";
import { useAuthStore } from "@/store/auth.store";
import {
    getUserRoleName,
    type FindAllResponse,
    type Post,
    type PostModerationLog,
    type PostRevision,
} from "@/types/api";
import { toast } from "@/lib/toast";

const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

export function usePostList(params?: QueryPostsParams) {
    const user = useAuthStore((s) => s.user);
    const roleName = getUserRoleName(user?.role);
    const isAdmin = roleName === "Admin";

    return useQuery<Post[]>({
        queryKey: projectQueryKey(["posts", isAdmin ? "admin" : "my", params]),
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
        queryKey: projectQueryKey(["posts", "paginated", isAdmin ? "admin" : "my", params]),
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
        queryKey: projectQueryKey(["posts", id]),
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
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["posts"]) });
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["dashboard"]) });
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
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["posts"]) });
            if (data?.id) {
                queryClient.invalidateQueries({ queryKey: projectQueryKey(["posts", data.id]) });
            }
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["dashboard"]) });
            if (data?.withdrawnFromReview) {
                toast.info("Post updated and withdrawn to DRAFT for re-review");
            } else {
                toast.success("Post updated successfully");
            }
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
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["posts"]) });
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["dashboard"]) });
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
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["posts"]) });
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["dashboard"]) });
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
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["posts"]) });
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["dashboard"]) });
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
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["posts"]) });
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["dashboard"]) });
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
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["posts"]) });
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["dashboard"]) });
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
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["posts"]) });
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["dashboard"]) });
            toast.info("Post rejected and returned to author");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to reject post")),
    });
}

export function usePendingPostCount(enabled = true) {
    return useQuery<{ count: number }>({
        queryKey: projectQueryKey(["posts", "pending-count"]),
        queryFn: async () => {
            const response = await postsApi.getPendingCount();
            return response.data || { count: 0 };
        },
        enabled,
        refetchInterval: 30000,
    });
}

export function useModerationLogs(id: string) {
    return useQuery<PostModerationLog[]>({
        queryKey: projectQueryKey(["posts", id, "moderation-logs"]),
        queryFn: async () => {
            const response = await postsApi.getModerationLogs(id);
            return response.data || [];
        },
        enabled: !!id,
    });
}

export function usePostRevisions(id: string) {
    return useQuery<PostRevision[]>({
        queryKey: projectQueryKey(["posts", id, "revisions"]),
        queryFn: async () => {
            const response = await postsApi.getRevisions(id);
            return response.data || [];
        },
        enabled: !!id,
    });
}

export function useRestoreRevision() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, version }: { id: string; version: number }) => {
            const response = await postsApi.restoreRevision(id, version);
            return response.data;
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["posts"]) });
            if (data?.id) {
                queryClient.invalidateQueries({ queryKey: projectQueryKey(["posts", data.id]) });
            }
            toast.success(
                data?.withdrawnFromReview
                    ? "Revision restored (post withdrawn to DRAFT)"
                    : "Revision restored successfully",
            );
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to restore revision")),
    });
}

export function useCreatePreviewToken() {
    return useMutation({
        mutationFn: async (id: string) => {
            const response = await postsApi.createPreviewToken(id);
            return response.data;
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to create preview link")),
    });
}

export function useSchedulePost() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, scheduledAt }: { id: string; scheduledAt: string }) => {
            const response = await postsApi.schedule(id, scheduledAt);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["posts"]) });
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["dashboard"]) });
            toast.success("Post scheduled for publication");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to schedule post")),
    });
}

export function useCancelSchedulePost() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            const response = await postsApi.cancelSchedule(id);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["posts"]) });
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["dashboard"]) });
            toast.success("Schedule cancelled (moved to DRAFT)");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to cancel schedule")),
    });
}

export function useRestorePost() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            const response = await postsApi.restore(id);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["posts"]) });
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["dashboard"]) });
            toast.success("Post restored successfully");
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to restore post")),
    });
}

export function usePostReactions(postId: string, enabled = true) {
    return useQuery({
        queryKey: projectQueryKey(["posts", postId, "reactions"]),
        queryFn: async () => {
            const [countRes, meRes] = await Promise.all([
                postsApi.getReactionCount(postId),
                postsApi.getMyReaction(postId).catch(() => ({ data: { reacted: false } })),
            ]);
            return {
                reactionCount: countRes.data?.reactionCount ?? 0,
                reacted: Boolean(meRes.data?.reacted),
            };
        },
        enabled: !!postId && enabled,
    });
}

export function useToggleReaction() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, type = "like" }: { id: string; type?: string }) => {
            const response = await postsApi.toggleReaction(id, type);
            return response.data;
        },
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["posts", variables.id, "reactions"]) });
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["posts"]) });
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to toggle reaction")),
    });
}

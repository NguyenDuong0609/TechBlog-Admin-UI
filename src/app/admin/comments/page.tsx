"use client";


import { projectQueryKey } from "@/lib/query-keys";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardBody, Button, Badge, Select } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { MessageSquare, EyeOff, Trash2, Loader2 } from "lucide-react";
import { usePostList } from "@/modules/techblog/posts/hooks/usePosts";
import { commentsApi } from "@/lib/api/comments.api";
import { toast } from "@/lib/toast";
import { getUserFullName, type CommentNode } from "@/types/api";

function CommentItem({
    comment,
    depth = 0,
    onHide,
    onDelete,
}: {
    comment: CommentNode;
    depth?: number;
    onHide: (id: string) => void;
    onDelete: (id: string) => void;
}) {
    return (
        <div className={depth > 0 ? "ml-8 pl-4 border-l-2 border-slate-100 mt-3" : "mt-4"}>
            <div className="p-4 rounded-xl bg-white border border-slate-200/80 flex items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-800">
                            {getUserFullName(comment.author)}
                        </span>
                        <span className="text-xs text-slate-400">
                            {comment.created_at ? formatDate(comment.created_at) : ""}
                        </span>
                        {comment.isHidden && (
                            <Badge variant="warning" size="sm">
                                Hidden
                            </Badge>
                        )}
                    </div>
                    <p className="text-sm text-slate-600">{comment.content}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                    {!comment.isHidden && (
                        <Button
                            variant="ghost"
                            size="sm"
                            title="Hide comment"
                            onClick={() => onHide(comment.id)}
                        >
                            <EyeOff size={15} className="text-amber-600" />
                        </Button>
                    )}
                    <Button
                        variant="ghost"
                        size="sm"
                        title="Delete comment"
                        onClick={() => onDelete(comment.id)}
                        className="text-red-500 hover:text-red-600 hover:bg-red-50"
                    >
                        <Trash2 size={15} />
                    </Button>
                </div>
            </div>
            {comment.children?.map((child) => (
                <CommentItem
                    key={child.id}
                    comment={child}
                    depth={depth + 1}
                    onHide={onHide}
                    onDelete={onDelete}
                />
            ))}
        </div>
    );
}

export default function CommentsPage() {
    const queryClient = useQueryClient();
    const { data: posts = [], isLoading: postsLoading } = usePostList({ limit: 100 });
    const [selectedPostId, setSelectedPostId] = useState<string>("");

    const activePostId = selectedPostId || posts[0]?.id || "";

    const { data: comments = [], isLoading: commentsLoading } = useQuery<CommentNode[]>({
        queryKey: projectQueryKey(["comments", activePostId]),
        queryFn: async () => {
            const res = await commentsApi.getPostTree(activePostId);
            const d = res.data;
            return Array.isArray(d) ? d : d?.items || [];
        },
        enabled: !!activePostId,
    });

    const hideMutation = useMutation({
        mutationFn: (id: string) => commentsApi.hide(id, "Moderated by admin"),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["comments", activePostId]) });
            toast.success("Comment hidden");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to hide comment"),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: string) => commentsApi.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["comments", activePostId]) });
            toast.success("Comment deleted");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to delete comment"),
    });

    const postOptions = posts.map((p) => ({ value: p.id, label: p.title }));

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Comments"
                description="Moderate comments across your blog posts"
                icon={MessageSquare}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Comments" },
                ]}
            />

            <Card>
                <CardBody>
                    {postsLoading ? (
                        <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                    ) : (
                        <div className="max-w-lg">
                            <Select
                                label="Select Post"
                                options={postOptions}
                                value={activePostId}
                                onChange={(val) => setSelectedPostId(val)}
                                fullWidth
                            />
                        </div>
                    )}
                </CardBody>
            </Card>

            {commentsLoading ? (
                <div className="flex bg-white h-48 items-center justify-center rounded-xl border border-slate-100">
                    <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
                </div>
            ) : comments.length === 0 ? (
                <Card>
                    <CardBody className="text-center py-12 text-slate-400">
                        No comments found for this post.
                    </CardBody>
                </Card>
            ) : (
                <div>
                    {comments.map((c) => (
                        <CommentItem
                            key={c.id}
                            comment={c}
                            onHide={(id) => hideMutation.mutate(id)}
                            onDelete={(id) => deleteMutation.mutate(id)}
                        />
                    ))}
                </div>
            )}
        </PageWrapper>
    );
}


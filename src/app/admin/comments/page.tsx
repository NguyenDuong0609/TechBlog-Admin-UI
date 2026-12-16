"use client";


import { projectQueryKey } from "@/lib/query-keys";
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardBody, Button, Badge, Select, Input, Modal } from "@/components/ui";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { AnimatePresence, motion } from "framer-motion";
import { fadeInUp } from "@/motion/variants";
import { cn, formatDate } from "@/lib/utils";
import { MessageSquare, EyeOff, Eye, Trash2, Loader2, Reply, Edit2, GitBranch, Send } from "lucide-react";
import { usePostList } from "@/modules/techblog/posts/hooks/usePosts";
import { commentsApi } from "@/lib/api/comments.api";
import { toast } from "@/lib/toast";
import { getUserFullName, type CommentNode } from "@/types/api";

function CommentItem({
    comment,
    depth = 0,
    onHide,
    onUnhide,
    onDelete,
    onReply,
    onEdit,
    onInspectTree,
}: {
    comment: CommentNode;
    depth?: number;
    onHide: (id: string) => void;
    onUnhide: (id: string) => void;
    onDelete: (id: string) => void;
    onReply: (id: string, content: string) => Promise<void>;
    onEdit: (id: string, content: string) => Promise<void>;
    onInspectTree: (comment: CommentNode) => void;
}) {
    const [replying, setReplying] = useState(false);
    const [replyText, setReplyText] = useState("");
    const [editing, setEditing] = useState(false);
    const [editText, setEditText] = useState(comment.content);

    return (
        <div className={depth > 0 ? "relative ml-6 sm:ml-8 pl-4 border-l-2 border-indigo-200/80 mt-3" : "mt-4"}>
            {depth > 0 && (
                <span className="absolute -left-[2px] top-6 h-0.5 w-3 bg-indigo-200/80" aria-hidden="true" />
            )}
            <div className="p-4 rounded-xl bg-white border border-slate-200/80 space-y-3 shadow-2xs">
                <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0 flex-1">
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
                        <AnimatePresence mode="wait">
                            {editing ? (
                                <motion.div
                                    key="edit-comment-form"
                                    variants={fadeInUp}
                                    initial="initial"
                                    animate="animate"
                                    exit="exit"
                                    className="flex gap-2 mt-2"
                                >
                                    <Input
                                        value={editText}
                                        onChange={(e) => setEditText(e.target.value)}
                                        fullWidth
                                    />
                                    <Button
                                        size="sm"
                                        onClick={async () => {
                                            if (!editText.trim()) return;
                                            await onEdit(comment.id, editText.trim());
                                            setEditing(false);
                                        }}
                                    >
                                        Save
                                    </Button>
                                    <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                                        Cancel
                                    </Button>
                                </motion.div>
                            ) : (
                                <p className="text-sm text-slate-600">{comment.content}</p>
                            )}
                        </AnimatePresence>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                        <Button
                            variant="ghost"
                            size="sm"
                            title="Reply"
                            onClick={() => setReplying((v) => !v)}
                        >
                            <Reply size={15} className="text-indigo-600" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            title="Edit comment"
                            onClick={() => {
                                setEditText(comment.content);
                                setEditing((v) => !v);
                            }}
                        >
                            <Edit2 size={15} className="text-slate-600" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            title="Inspect ancestors & descendants"
                            onClick={() => onInspectTree(comment)}
                        >
                            <GitBranch size={15} className="text-slate-600" />
                        </Button>
                        {comment.isHidden ? (
                            <Button
                                variant="ghost"
                                size="sm"
                                title="Unhide comment"
                                onClick={() => onUnhide(comment.id)}
                            >
                                <Eye size={15} className="text-emerald-600" />
                            </Button>
                        ) : (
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
                <AnimatePresence>
                    {replying && (
                        <motion.div
                            key="reply-comment-form"
                            variants={fadeInUp}
                            initial="initial"
                            animate="animate"
                            exit="exit"
                            className="flex gap-2 pt-2 border-t border-slate-100"
                        >
                            <Input
                                placeholder="Write a reply..."
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                fullWidth
                            />
                            <Button
                                size="sm"
                                icon={Send}
                                onClick={async () => {
                                    if (!replyText.trim()) return;
                                    await onReply(comment.id, replyText.trim());
                                    setReplyText("");
                                    setReplying(false);
                                }}
                            >
                                Reply
                            </Button>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
            {comment.children?.map((child) => (
                <CommentItem
                    key={child.id}
                    comment={child}
                    depth={depth + 1}
                    onHide={onHide}
                    onUnhide={onUnhide}
                    onDelete={onDelete}
                    onReply={onReply}
                    onEdit={onEdit}
                    onInspectTree={onInspectTree}
                />
            ))}
        </div>
    );
}

export default function CommentsPage() {
    const queryClient = useQueryClient();
    const { data: posts = [], isLoading: postsLoading } = usePostList({ limit: 100 });
    const [selectedPostId, setSelectedPostId] = useState<string>("");
    const [statusFilter, setStatusFilter] = useState<"all" | "hidden">("all");
    const [newComment, setNewComment] = useState("");
    const [inspectingComment, setInspectingComment] = useState<CommentNode | null>(null);
    const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);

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

    const { data: treeContext, isLoading: isTreeLoading } = useQuery({
        queryKey: projectQueryKey(["comments", "context", inspectingComment?.id]),
        queryFn: async () => {
            const [ancRes, descRes] = await Promise.all([
                commentsApi.getAncestors(inspectingComment!.id),
                commentsApi.getDescendants(inspectingComment!.id),
            ]);
            return {
                ancestors: ancRes.data || [],
                descendants: descRes.data || [],
            };
        },
        enabled: !!inspectingComment?.id,
    });

    const createRootMutation = useMutation({
        mutationFn: ({ postId, content }: { postId: string; content: string }) =>
            commentsApi.createRoot(postId, content),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["comments", activePostId]) });
            setNewComment("");
            toast.success("Comment posted");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to post comment"),
    });

    const replyMutation = useMutation({
        mutationFn: ({ id, content }: { id: string; content: string }) =>
            commentsApi.reply(id, activePostId, content),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["comments", activePostId]) });
            toast.success("Reply posted");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to reply"),
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, content }: { id: string; content: string }) =>
            commentsApi.update(id, content),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["comments", activePostId]) });
            toast.success("Comment updated");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to update comment"),
    });

    const hideMutation = useMutation({
        mutationFn: (id: string) => commentsApi.hide(id, "Moderated by admin"),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["comments", activePostId]) });
            toast.success("Comment hidden");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to hide comment"),
    });

    const unhideMutation = useMutation({
        mutationFn: (id: string) => commentsApi.unhide(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["comments", activePostId]) });
            toast.success("Comment unhidden");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to unhide comment"),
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

    const filteredComments = useMemo(() => {
        if (statusFilter === "all") return comments;
        const filterHidden = (nodes: CommentNode[]): CommentNode[] =>
            nodes.reduce<CommentNode[]>((acc, node) => {
                const filteredChildren = node.children ? filterHidden(node.children) : [];
                if (node.isHidden || filteredChildren.length > 0) {
                    acc.push({ ...node, children: filteredChildren });
                }
                return acc;
            }, []);
        return filterHidden(comments);
    }, [comments, statusFilter]);

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Comments"
                description="Moderate and reply to comments across your blog posts"
                icon={MessageSquare}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Comments" },
                ]}
            />

            <Card>
                <CardBody className="space-y-4">
                    {postsLoading ? (
                        <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                    ) : (
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                            <div className="flex-1 max-w-lg">
                                <Select
                                    label="Select Post"
                                    options={postOptions}
                                    value={activePostId}
                                    onChange={(val) => setSelectedPostId(val)}
                                    fullWidth
                                />
                            </div>
                            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 self-start sm:self-auto">
                                {([
                                    { key: "all", label: "All" },
                                    { key: "hidden", label: "Hidden" },
                                ] as const).map((tab) => (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        onClick={() => setStatusFilter(tab.key)}
                                        className={cn(
                                            "px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all",
                                            statusFilter === tab.key
                                                ? "bg-white text-[#3525CD] shadow-2xs"
                                                : "text-slate-600 hover:text-slate-900"
                                        )}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                    {activePostId && (
                        <div className="flex gap-2 pt-2 border-t border-slate-100">
                            <Input
                                placeholder="Add a root comment to this post..."
                                value={newComment}
                                onChange={(e) => setNewComment(e.target.value)}
                                fullWidth
                            />
                            <Button
                                icon={Send}
                                isLoading={createRootMutation.isPending}
                                disabled={!newComment.trim()}
                                onClick={() =>
                                    createRootMutation.mutate({
                                        postId: activePostId,
                                        content: newComment.trim(),
                                    })
                                }
                            >
                                Comment
                            </Button>
                        </div>
                    )}
                </CardBody>
            </Card>

            {commentsLoading ? (
                <div className="flex bg-white h-48 items-center justify-center rounded-xl border border-slate-100">
                    <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
                </div>
            ) : filteredComments.length === 0 ? (
                <Card>
                    <CardBody className="text-center py-12 text-slate-400">
                        {statusFilter === "hidden"
                            ? "No hidden comments found for this post."
                            : "No comments found for this post."}
                    </CardBody>
                </Card>
            ) : (
                <div>
                    {filteredComments.map((c) => (
                        <CommentItem
                            key={c.id}
                            comment={c}
                            onHide={(id) => hideMutation.mutate(id)}
                            onUnhide={(id) => unhideMutation.mutate(id)}
                            onDelete={(id) => setDeletingCommentId(id)}
                            onReply={async (id, content) => {
                                await replyMutation.mutateAsync({ id, content });
                            }}
                            onEdit={async (id, content) => {
                                await updateMutation.mutateAsync({ id, content });
                            }}
                            onInspectTree={(comment) => setInspectingComment(comment)}
                        />
                    ))}
                </div>
            )}

            <ConfirmDeleteModal
                isOpen={!!deletingCommentId}
                onClose={() => setDeletingCommentId(null)}
                onConfirm={async () => {
                    if (!deletingCommentId) return;
                    await deleteMutation.mutateAsync(deletingCommentId);
                    setDeletingCommentId(null);
                }}
                title="Delete Comment"
                message="Are you sure you want to permanently delete this comment and its replies?"
                isLoading={deleteMutation.isPending}
            />

            <Modal
                isOpen={!!inspectingComment}
                onClose={() => setInspectingComment(null)}
                title="Comment Thread Context"
                size="lg"
            >
                {isTreeLoading ? (
                    <div className="flex justify-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                    </div>
                ) : (
                    <div className="space-y-4 text-sm">
                        <div>
                            <h4 className="font-semibold text-slate-700 mb-2">
                                Ancestors ({treeContext?.ancestors.length ?? 0})
                            </h4>
                            {treeContext?.ancestors.length ? (
                                <div className="space-y-1.5">
                                    {treeContext.ancestors.map((a) => (
                                        <div key={a.id} className="p-2 rounded bg-slate-50 border border-slate-200">
                                            <span className="font-medium">{getUserFullName(a.author)}: </span>
                                            <span className="text-slate-600">{a.content}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-slate-400 text-xs">Root comment (no ancestors).</p>
                            )}
                        </div>
                        <div>
                            <h4 className="font-semibold text-slate-700 mb-2">
                                Descendants ({treeContext?.descendants.length ?? 0})
                            </h4>
                            {treeContext?.descendants.length ? (
                                <div className="space-y-1.5">
                                    {treeContext.descendants.map((d) => (
                                        <div key={d.id} className="p-2 rounded bg-slate-50 border border-slate-200">
                                            <span className="font-medium">{getUserFullName(d.author)}: </span>
                                            <span className="text-slate-600">{d.content}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-slate-400 text-xs">No replies.</p>
                            )}
                        </div>
                    </div>
                )}
            </Modal>
        </PageWrapper>
    );
}


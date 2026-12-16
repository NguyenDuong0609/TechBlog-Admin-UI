"use client";


import { projectQueryKey } from "@/lib/query-keys";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    BookOpen,
    Check,
    Clock3,
    Database,
    ExternalLink,
    Loader2,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody, Input, Modal, Select } from "@/components/ui";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { motion } from "framer-motion";
import { transition } from "@/motion/transitions";
import { cn, formatDate } from "@/lib/utils";
import {
    contentSourcesApi,
    type ContentSource,
    type ContentSourcePayload,
    type ExternalArticle,
    type ExternalArticleStatus,
    type VibloArticlePreview,
} from "@/lib/api/content-sources.api";
import { toast } from "@/lib/toast";

type SourcesTab = "sources" | "articles" | "discover";

const ARTICLE_PAGE_SIZE = 20;

function getErrorMessage(error: unknown, fallback: string) {
    return error instanceof Error ? error.message : fallback;
}

const STATUS_BADGE_MAP: Record<string, "default" | "info" | "success" | "danger" | "warning"> = {
    DISCOVERED: "default",
    IMPORTED: "info",
    DRAFT_CREATED: "success",
    completed: "success",
    failed: "danger",
    active: "info",
    waiting: "warning",
    enabled: "success",
    disabled: "default",
};

function StatusPill({ status }: { status: string }) {
    return (
        <Badge variant={STATUS_BADGE_MAP[status] || "default"} size="sm" dot>
            {status.replaceAll("_", " ")}
        </Badge>
    );
}

export default function ContentSourcesPage() {
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState<SourcesTab>("sources");
    const [editingSource, setEditingSource] = useState<ContentSource | null>(null);
    const [deletingSource, setDeletingSource] = useState<ContentSource | null>(null);
    const [isSourceModalOpen, setIsSourceModalOpen] = useState(false);
    const [jobId, setJobId] = useState("");
    const [articleStatus, setArticleStatus] = useState<ExternalArticleStatus | "">("");
    const [selectedSourceId, setSelectedSourceId] = useState<string>("");
    const [previewArticleId, setPreviewArticleId] = useState<string | null>(null);
    const [articleOffset, setArticleOffset] = useState(0);
    const [queryInput, setQueryInput] = useState("");
    const [authorInput, setAuthorInput] = useState("");
    const [submittedSearch, setSubmittedSearch] = useState<{ q?: string; author?: string } | null>(null);
    const [form, setForm] = useState({
        name: "",
        cronPattern: "",
        enabled: true,
        q: "",
        author: "",
    });

    const sourcesQuery = useQuery({
        queryKey: projectQueryKey(["content-sources"]),
        queryFn: async () => (await contentSourcesApi.getSources()).data || [],
    });
    const sources = sourcesQuery.data || [];

    const articlesQuery = useQuery({
        queryKey: projectQueryKey(["external-articles", selectedSourceId, articleStatus, articleOffset]),
        queryFn: async () => {
            const params = {
                status: articleStatus || undefined,
                offset: articleOffset,
                limit: ARTICLE_PAGE_SIZE,
            };
            return selectedSourceId
                ? (await contentSourcesApi.getSourceArticles(selectedSourceId, params)).data
                : (await contentSourcesApi.getArticles(params)).data;
        },
        enabled: activeTab === "articles",
    });
    const articlePage = articlesQuery.data;

    const articleDetailQuery = useQuery({
        queryKey: projectQueryKey(["external-article-detail", previewArticleId]),
        queryFn: async () => (await contentSourcesApi.getArticle(previewArticleId!)).data,
        enabled: Boolean(previewArticleId),
    });

    const vibloQuery = useQuery({
        queryKey: projectQueryKey(["viblo-search", submittedSearch]),
        queryFn: async () => (await contentSourcesApi.searchViblo({
            ...submittedSearch,
            limit: 20,
            offset: 0,
        })).data,
        enabled: activeTab === "discover" && submittedSearch !== null,
    });

    const jobQuery = useQuery({
        queryKey: projectQueryKey(["content-source-job", jobId]),
        queryFn: async () => (await contentSourcesApi.getJobStatus(jobId)).data,
        enabled: Boolean(jobId),
        refetchInterval: (query) => {
            if (query.state.error) return false;
            const state = query.state.data?.state;
            return state === "completed" || state === "failed" ? false : 2500;
        },
    });

    const saveSourceMutation = useMutation({
        mutationFn: async (payload: ContentSourcePayload) =>
            editingSource
                ? contentSourcesApi.updateSource(editingSource.id, payload)
                : contentSourcesApi.createSource(payload),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["content-sources"]) });
            toast.success(editingSource ? "Content source updated" : "Content source created");
            setIsSourceModalOpen(false);
        },
        onError: (error) => toast.error(getErrorMessage(error, "Unable to save content source")),
    });

    const deleteSourceMutation = useMutation({
        mutationFn: (id: string) => contentSourcesApi.deleteSource(id),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["content-sources"]) });
            toast.success("Content source deleted");
        },
        onError: (error) => toast.error(getErrorMessage(error, "Unable to delete content source")),
    });

    const toggleSourceMutation = useMutation({
        mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
            contentSourcesApi.updateSource(id, { enabled }),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["content-sources"]) });
            toast.success("Content source updated");
        },
        onError: (error) => toast.error(getErrorMessage(error, "Unable to update content source")),
    });

    const refreshSourceMutation = useMutation({
        mutationFn: (id: string) => contentSourcesApi.refreshSource(id),
        onSuccess: async (response) => {
            setJobId(response.data.jobId);
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["content-sources"]) });
            toast.success("Source refresh queued");
        },
        onError: (error) => toast.error(getErrorMessage(error, "Unable to refresh source")),
    });

    const importArticleMutation = useMutation({
        mutationFn: (article: VibloArticlePreview) =>
            contentSourcesApi.importVibloArticle({
                externalId: article.externalId,
                articleUrl: article.articleUrl,
            }),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["external-articles"]) });
            toast.success("Article imported for review");
        },
        onError: (error) => toast.error(getErrorMessage(error, "Unable to import article")),
    });

    const createDraftMutation = useMutation({
        mutationFn: (articleId: string) => contentSourcesApi.createDraft(articleId),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["external-articles"]) });
            toast.success("Draft created from imported article");
        },
        onError: (error) => toast.error(getErrorMessage(error, "Unable to create draft")),
    });

    const openSourceForm = (source?: ContentSource) => {
        setEditingSource(source || null);
        setForm({
            name: source?.name || "",
            cronPattern: source?.cronPattern || "",
            enabled: source?.enabled ?? true,
            q: source?.filters?.q || "",
            author: source?.filters?.author || "",
        });
        setIsSourceModalOpen(true);
    };

    const handleSourceSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const payload: ContentSourcePayload = {
            name: form.name.trim(),
            provider: "VIBLO",
            cronPattern: form.cronPattern.trim() || null,
            enabled: form.enabled,
            filters: {
                ...(form.q.trim() ? { q: form.q.trim() } : {}),
                ...(form.author.trim() ? { author: form.author.trim() } : {}),
            },
        };
        saveSourceMutation.mutate(payload);
    };

    const handleSearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSubmittedSearch({
            ...(queryInput.trim() ? { q: queryInput.trim() } : {}),
            ...(authorInput.trim() ? { author: authorInput.trim() } : {}),
        });
    };

    const setTab = (tab: SourcesTab) => {
        setActiveTab(tab);
        if (tab === "articles") {
            void queryClient.invalidateQueries({ queryKey: projectQueryKey(["external-articles"]) });
        }
    };

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Content Sources"
                description="Manage scheduled sources and review externally discovered articles"
                icon={Database}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Content Sources" },
                ]}
                actions={
                    activeTab === "sources" ? (
                        <Button icon={Plus} onClick={() => openSourceForm()}>
                            Add Source
                        </Button>
                    ) : undefined
                }
            />

            <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
                {([
                    ["sources", "Sources"],
                    ["articles", "Imported Articles"],
                    ["discover", "Discover Viblo"],
                ] as const).map(([tab, label]) => (
                    <button
                        key={tab}
                        type="button"
                        onClick={() => setTab(tab)}
                        className={cn(
                            "relative rounded-lg px-4 py-2 text-xs font-bold transition-colors",
                            activeTab === tab
                                ? "text-white"
                                : "text-slate-600 hover:text-slate-900"
                        )}
                    >
                        {activeTab === tab && (
                            <motion.span
                                layoutId="content-sources-tab"
                                className="absolute inset-0 rounded-lg bg-[#3525CD]"
                                transition={transition}
                            />
                        )}
                        <span className="relative z-10">{label}</span>
                    </button>
                ))}
            </div>

            {jobId && (
                <Card
                    className={cn(
                        "transition-colors",
                        jobQuery.data?.state !== "completed" && jobQuery.data?.state !== "failed"
                            ? "border-[#3525CD]/30 bg-indigo-50/40"
                            : ""
                    )}
                >
                    <CardBody className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            {jobQuery.data?.state !== "completed" && jobQuery.data?.state !== "failed" ? (
                                <span className="relative flex h-3 w-3">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#3525CD] opacity-75" />
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-[#3525CD]" />
                                </span>
                            ) : (
                                <Clock3 className="h-4 w-4 text-slate-500" />
                            )}
                            <div>
                                <p className="text-sm font-semibold text-slate-800">Refresh job</p>
                                <p className="text-xs text-slate-500 font-mono">{jobQuery.data?.id || jobId}</p>
                                {jobQuery.data?.failedReason && (
                                    <p className="mt-1 text-xs text-red-600">{jobQuery.data.failedReason}</p>
                                )}
                                {jobQuery.error && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {getErrorMessage(jobQuery.error, "Unable to load job status")}
                                    </p>
                                )}
                            </div>
                        </div>
                        {jobQuery.data && <StatusPill status={jobQuery.data.state} />}
                    </CardBody>
                </Card>
            )}

            {activeTab === "sources" && (
                <Card>
                    {sourcesQuery.isLoading ? (
                        <CardBody className="flex h-40 items-center justify-center">
                            <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                        </CardBody>
                    ) : sourcesQuery.error ? (
                        <CardBody className="text-sm text-red-600">
                            Unable to load sources: {getErrorMessage(sourcesQuery.error, "Request failed")}
                        </CardBody>
                    ) : sources.length === 0 ? (
                        <CardBody className="py-12 text-center text-sm text-slate-500">
                            No sources configured yet.
                        </CardBody>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {sources.map((source) => (
                                <div key={source.id} className="flex flex-wrap items-start justify-between gap-4 p-5">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h2 className="font-semibold text-slate-800">{source.name}</h2>
                                            <StatusPill status={source.enabled ? "enabled" : "disabled"} />
                                            <span className="text-xs text-slate-500">{source.provider}</span>
                                        </div>
                                        <p className="mt-1 text-sm text-slate-500">
                                            {source.cronPattern ? `Schedule: ${source.cronPattern}` : "Manual refresh only"}
                                            {source.filters?.q ? ` · Search: ${source.filters.q}` : ""}
                                            {source.filters?.author ? ` · Author: ${source.filters.author}` : ""}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-400">
                                            Last run: {source.lastRunAt ? formatDate(source.lastRunAt) : "Never"}
                                        </p>
                                        {source.lastError && (
                                            <p className="mt-2 text-xs text-red-600">{source.lastError}</p>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            icon={RefreshCw}
                                            disabled={!source.enabled || refreshSourceMutation.isPending}
                                            onClick={() => refreshSourceMutation.mutate(source.id)}
                                        >
                                            Refresh
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => toggleSourceMutation.mutate({
                                                id: source.id,
                                                enabled: !source.enabled,
                                            })}
                                        >
                                            {source.enabled ? "Disable" : "Enable"}
                                        </Button>
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            onClick={() => {
                                                setSelectedSourceId(source.id);
                                                setArticleOffset(0);
                                                setActiveTab("articles");
                                            }}
                                        >
                                            Articles
                                        </Button>
                                        <Button variant="ghost" size="sm" onClick={() => openSourceForm(source)}>
                                            <Pencil size={15} />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-red-600 hover:bg-red-50"
                                            disabled={deleteSourceMutation.isPending}
                                            onClick={() => setDeletingSource(source)}
                                        >
                                            <Trash2 size={15} />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>
            )}

            {activeTab === "articles" && (
                <Card>
                    <CardBody className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200">
                        <div>
                            <h2 className="font-semibold text-slate-800">External article review</h2>
                            <p className="mt-1 text-sm text-slate-500">Only imported articles can be turned into local drafts.</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="w-48">
                                <Select
                                    options={[
                                        { value: "", label: "All sources" },
                                        ...sources.map((s) => ({ value: s.id, label: s.name })),
                                    ]}
                                    value={selectedSourceId}
                                    onChange={(val) => {
                                        setSelectedSourceId(val);
                                        setArticleOffset(0);
                                    }}
                                    fullWidth
                                />
                            </div>
                            <div className="w-44">
                                <Select
                                    options={[
                                        { value: "", label: "All statuses" },
                                        { value: "DISCOVERED", label: "Discovered" },
                                        { value: "IMPORTED", label: "Imported" },
                                        { value: "DRAFT_CREATED", label: "Draft created" },
                                    ]}
                                    value={articleStatus}
                                    onChange={(val) => {
                                        setArticleStatus(val as ExternalArticleStatus | "");
                                        setArticleOffset(0);
                                    }}
                                    fullWidth
                                />
                            </div>
                        </div>
                    </CardBody>
                    {articlesQuery.isLoading ? (
                        <CardBody className="flex h-40 items-center justify-center">
                            <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                        </CardBody>
                    ) : articlesQuery.error ? (
                        <CardBody className="text-sm text-red-600">
                            Unable to load articles: {getErrorMessage(articlesQuery.error, "Request failed")}
                        </CardBody>
                    ) : (articlePage?.items || []).length === 0 ? (
                        <CardBody className="py-12 text-center text-sm text-slate-500">
                            No external articles found for this filter.
                        </CardBody>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {(articlePage?.items || []).map((article: ExternalArticle) => (
                                <ArticleRow
                                    key={article.id}
                                    article={article}
                                    onPreview={() => setPreviewArticleId(article.id)}
                                    onCreateDraft={() => createDraftMutation.mutate(article.id)}
                                    isCreatingDraft={createDraftMutation.isPending}
                                />
                            ))}
                        </div>
                    )}
                    <CardBody className="flex items-center justify-between border-t border-slate-200">
                        <span className="text-xs text-slate-500">
                            {articlePage?.total ?? 0} articles
                        </span>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={articleOffset === 0}
                                onClick={() => setArticleOffset(Math.max(0, articleOffset - ARTICLE_PAGE_SIZE))}
                            >
                                Previous
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={articleOffset + ARTICLE_PAGE_SIZE >= (articlePage?.total ?? 0)}
                                onClick={() => setArticleOffset(articleOffset + ARTICLE_PAGE_SIZE)}
                            >
                                Next
                            </Button>
                        </div>
                    </CardBody>
                </Card>
            )}

            {activeTab === "discover" && (
                <div className="space-y-4">
                    <Card>
                        <CardBody>
                            <form onSubmit={handleSearch} className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
                                <Input
                                    label="Search Viblo via Google"
                                    placeholder="Keyword in Viblo posts"
                                    value={queryInput}
                                    onChange={(event) => setQueryInput(event.target.value)}
                                    required
                                    fullWidth
                                />
                                <Input
                                    label="Author (optional)"
                                    placeholder="Author name"
                                    value={authorInput}
                                    onChange={(event) => setAuthorInput(event.target.value)}
                                    fullWidth
                                />
                                <Button type="submit" icon={Search} isLoading={vibloQuery.isFetching}>
                                    Search articles
                                </Button>
                            </form>
                            <p className="mt-3 text-xs text-slate-500">
                                Search uses Google-indexed Viblo posts. Full article content is fetched only after you select Import.
                            </p>
                        </CardBody>
                    </Card>
                    {vibloQuery.error && (
                        <p className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700">
                            Search failed: {getErrorMessage(vibloQuery.error, "Request failed")}
                        </p>
                    )}
                    {vibloQuery.isLoading && (
                        <div className="flex h-32 items-center justify-center">
                            <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                        </div>
                    )}
                    {vibloQuery.data && (
                        <Card>
                            {(vibloQuery.data.items || []).length === 0 ? (
                                <CardBody className="py-10 text-center text-sm text-slate-500">
                                    No matching Viblo articles.
                                </CardBody>
                            ) : (
                                <div className="divide-y divide-slate-100">
                                    {vibloQuery.data.items.map((article: VibloArticlePreview) => (
                                        <div key={article.externalId} className="flex flex-wrap items-start justify-between gap-4 p-5">
                                            <div className="min-w-0 flex-1">
                                                <a
                                                    href={article.articleUrl}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="font-semibold text-slate-800 hover:text-indigo-600"
                                                >
                                                    {article.title}
                                                </a>
                                                <p className="mt-1 text-xs text-slate-500">
                                                    {article.authorName || "Unknown author"}
                                                    {article.publishedAt ? ` · ${formatDate(article.publishedAt)}` : ""}
                                                </p>
                                                {article.description && (
                                                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                                                        {article.description}
                                                    </p>
                                                )}
                                                {!!article.tags?.length && (
                                                    <p className="mt-2 text-xs text-slate-400">{article.tags.join(" · ")}</p>
                                                )}
                                            </div>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                icon={BookOpen}
                                                isLoading={importArticleMutation.isPending}
                                                onClick={() => importArticleMutation.mutate(article)}
                                            >
                                                Import for review
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Card>
                    )}
                </div>
            )}

            <Modal
                isOpen={isSourceModalOpen}
                onClose={() => setIsSourceModalOpen(false)}
                title={editingSource ? "Edit content source" : "Add content source"}
            >
                <form onSubmit={handleSourceSubmit} className="space-y-4">
                    <Input
                        label="Source name"
                        value={form.name}
                        onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                        minLength={2}
                        maxLength={100}
                        required
                        fullWidth
                    />
                    <Input
                        label="Cron schedule (optional)"
                        placeholder="0 */6 * * *"
                        helperText="Leave blank for manual refresh only. Use a five-field cron expression."
                        value={form.cronPattern}
                        onChange={(event) => setForm((current) => ({ ...current, cronPattern: event.target.value }))}
                        fullWidth
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                            label="Default search filter"
                            value={form.q}
                            onChange={(event) => setForm((current) => ({ ...current, q: event.target.value }))}
                            fullWidth
                        />
                        <Input
                            label="Default author filter"
                            value={form.author}
                            onChange={(event) => setForm((current) => ({ ...current, author: event.target.value }))}
                            fullWidth
                        />
                    </div>
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                        <input
                            type="checkbox"
                            checked={form.enabled}
                            onChange={(event) => setForm((current) => ({ ...current, enabled: event.target.checked }))}
                            className="h-4 w-4 accent-indigo-600"
                        />
                        Enable this source
                    </label>
                    <div className="flex justify-end gap-2 pt-2">
                        <Button type="button" variant="ghost" onClick={() => setIsSourceModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" isLoading={saveSourceMutation.isPending} disabled={form.name.trim().length < 2}>
                            {editingSource ? "Save changes" : "Create source"}
                        </Button>
                    </div>
                </form>
            </Modal>

            <Modal
                isOpen={Boolean(previewArticleId)}
                onClose={() => setPreviewArticleId(null)}
                title={articleDetailQuery.data?.title || "External Article"}
                size="lg"
            >
                {articleDetailQuery.isLoading ? (
                    <div className="flex h-36 items-center justify-center">
                        <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                    </div>
                ) : articleDetailQuery.data ? (
                    <div className="space-y-3 text-sm">
                        <div className="flex flex-wrap items-center gap-2">
                            <StatusPill status={articleDetailQuery.data.status} />
                            <span className="text-xs text-slate-500">
                                {articleDetailQuery.data.authorName || "Unknown author"}
                            </span>
                        </div>
                        {articleDetailQuery.data.description && (
                            <p className="text-slate-600 italic">{articleDetailQuery.data.description}</p>
                        )}
                        {articleDetailQuery.data.content ? (
                            <pre className="max-h-80 overflow-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-700 whitespace-pre-wrap border border-slate-200">
                                {articleDetailQuery.data.content}
                            </pre>
                        ) : (
                            <p className="text-xs text-slate-400">
                                Full content has not been imported yet.
                            </p>
                        )}
                    </div>
                ) : null}
            </Modal>

            <ConfirmDeleteModal
                isOpen={!!deletingSource}
                onClose={() => setDeletingSource(null)}
                onConfirm={async () => {
                    if (!deletingSource) return;
                    await deleteSourceMutation.mutateAsync(deletingSource.id);
                    setDeletingSource(null);
                }}
                title="Delete Content Source"
                message={`Are you sure you want to delete "${deletingSource?.name}"?`}
                isLoading={deleteSourceMutation.isPending}
            />
        </PageWrapper>
    );
}

function ArticleRow({
    article,
    onPreview,
    onCreateDraft,
    isCreatingDraft,
}: {
    article: ExternalArticle;
    onPreview: () => void;
    onCreateDraft: () => void;
    isCreatingDraft: boolean;
}) {
    return (
        <div className="flex flex-wrap items-start justify-between gap-4 p-5">
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-800">{article.title}</h3>
                    <StatusPill status={article.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                    {article.authorName || "Unknown author"}
                    {article.publishedAt ? ` · ${formatDate(article.publishedAt)}` : ""}
                </p>
                {article.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">{article.description}</p>
                )}
                <a
                    href={article.articleUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
                >
                    View source <ExternalLink size={12} />
                </a>
            </div>
            <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={onPreview}>
                    Inspect
                </Button>
                {article.status === "IMPORTED" && (
                    <Button size="sm" icon={Check} isLoading={isCreatingDraft} onClick={onCreateDraft}>
                        Create draft
                    </Button>
                )}
                {article.postId && (
                    <Link
                        href={`/admin/posts/${article.postId}/edit`}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Open draft
                    </Link>
                )}
            </div>
        </div>
    );
}

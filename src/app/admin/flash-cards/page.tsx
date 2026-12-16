"use client";


import { projectQueryKey } from "@/lib/query-keys";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpenCheck, Check, Clock3, Edit2, Loader2, Plus, RotateCcw, Send, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button, Card, CardBody, Input, Modal, Select } from "@/components/ui";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { motion } from "framer-motion";
import { transition } from "@/motion/transitions";
import { cn, formatDate } from "@/lib/utils";
import {
    flashCardsStateApi,
    type FlashCardStateItem,
    type FlashCardStateName,
    type FlashCardTransition,
} from "@/lib/api/flash-cards-state.api";
import { flashCardsApi, type FlashCardItem } from "@/lib/api/flash-cards.api";
import { toast } from "@/lib/toast";

type ReviewAction = "submit" | "approve" | "reject" | "publish";
const PAGE_SIZE = 50;

const stateLabels: Record<FlashCardStateName, string> = {
    draft: "Draft",
    in_review: "In review",
    approved_one: "First approval",
    approved_two: "Ready to publish",
    published: "Published",
};

const WORKFLOW_STEPS: FlashCardStateName[] = [
    "draft",
    "in_review",
    "approved_one",
    "approved_two",
    "published",
];

function stateClass(state: FlashCardStateName) {
    if (state === "published") return "bg-emerald-50 text-emerald-700";
    if (state === "in_review" || state.startsWith("approved")) return "bg-amber-50 text-amber-700";
    return "bg-slate-100 text-slate-600";
}

function userName(user?: FlashCardStateItem["createdBy"] | FlashCardTransition["transitionedBy"]) {
    if (!user) return "Unknown";
    const name = [user.first_name, user.last_name].filter(Boolean).join(" ").trim();
    return name || user.username || "Unknown";
}

function getErrorMessage(error: unknown) {
    return error instanceof Error ? error.message : "Request failed";
}

export default function FlashCardReviewPage() {
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState<"workflow" | "library">("workflow");
    const [offset, setOffset] = useState(0);
    const [stateFilter, setStateFilter] = useState<FlashCardStateName | "">("");
    const [selectedCard, setSelectedCard] = useState<FlashCardStateItem | null>(null);
    const [pendingAction, setPendingAction] = useState<ReviewAction | null>(null);
    const [comment, setComment] = useState("");
    const [isStateFormOpen, setIsStateFormOpen] = useState(false);
    const [editingStateCard, setEditingStateCard] = useState<FlashCardStateItem | null>(null);
    const [stateForm, setStateForm] = useState({ title: "", question: "", answer: "" });

    // Library CRUD state
    const [isLibModalOpen, setIsLibModalOpen] = useState(false);
    const [editingLibCard, setEditingLibCard] = useState<FlashCardItem | null>(null);
    const [deletingLibCard, setDeletingLibCard] = useState<FlashCardItem | null>(null);
    const [libForm, setLibForm] = useState({
        vocabulary: "",
        definition: "",
        meaning: "",
        pronunciation: "",
        examplesText: "",
        imageUrl: "",
    });
    const [libImageFile, setLibImageFile] = useState<File | null>(null);

    const cardsQuery = useQuery({
        queryKey: projectQueryKey(["flash-card-states", offset]),
        queryFn: async () => (await flashCardsStateApi.getAll(PAGE_SIZE, offset)).data,
    });

    const allowedQuery = useQuery({
        queryKey: projectQueryKey(["flash-card-allowed-transitions", selectedCard?.id]),
        queryFn: async () => (await flashCardsStateApi.getAllowedTransitions(selectedCard!.id)).data,
        enabled: Boolean(selectedCard),
    });

    const historyQuery = useQuery({
        queryKey: projectQueryKey(["flash-card-transitions", selectedCard?.id]),
        queryFn: async () => (await flashCardsStateApi.getTransitionHistory(selectedCard!.id)).data,
        enabled: Boolean(selectedCard),
    });

    const libQuery = useQuery({
        queryKey: projectQueryKey(["flash-cards-library"]),
        queryFn: async () => {
            const res = await flashCardsApi.getAll();
            const d = res.data;
            return Array.isArray(d) ? d : d?.items ?? [];
        },
        enabled: activeTab === "library",
    });

    const saveStateMutation = useMutation({
        mutationFn: async () => {
            if (editingStateCard) {
                return flashCardsStateApi.update(editingStateCard.id, stateForm);
            }
            return flashCardsStateApi.create(stateForm);
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["flash-card-states"]) });
            toast.success(editingStateCard ? "Draft updated" : "Draft created");
            setIsStateFormOpen(false);
        },
        onError: (err) => toast.error(getErrorMessage(err)),
    });

    const saveLibMutation = useMutation({
        mutationFn: async () => {
            const examples = libForm.examplesText
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean);
            if (editingLibCard) {
                return flashCardsApi.update(editingLibCard.id, {
                    vocabulary: libForm.vocabulary.trim(),
                    definition: libForm.definition.trim(),
                    meaning: libForm.meaning.trim(),
                    pronunciation: libForm.pronunciation.trim() || undefined,
                    examples,
                });
            }
            const fd = new FormData();
            fd.append("vocabulary", libForm.vocabulary.trim());
            fd.append("definition", libForm.definition.trim());
            fd.append("meaning", libForm.meaning.trim());
            if (libForm.pronunciation.trim()) fd.append("pronunciation", libForm.pronunciation.trim());
            examples.forEach((ex) => fd.append("examples", ex));
            if (libImageFile) {
                fd.append("image", libImageFile);
            } else if (libForm.imageUrl.trim()) {
                fd.append("image", libForm.imageUrl.trim());
            }
            return flashCardsApi.create(fd);
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["flash-cards-library"]) });
            toast.success(editingLibCard ? "Flash card updated" : "Flash card created");
            setIsLibModalOpen(false);
        },
        onError: (err) => toast.error(getErrorMessage(err)),
    });

    const deleteLibMutation = useMutation({
        mutationFn: (id: string) => flashCardsApi.delete(id),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["flash-cards-library"]) });
            toast.success("Flash card deleted");
        },
        onError: (err) => toast.error(getErrorMessage(err)),
    });

    const actionMutation = useMutation({
        mutationFn: async ({ id, action, comment: actionComment }: {
            id: string;
            action: ReviewAction;
            comment: string;
        }) => {
            if (action === "submit") return flashCardsStateApi.submit(id, actionComment || undefined);
            if (action === "approve") return flashCardsStateApi.approve(id, actionComment || undefined);
            if (action === "reject") return flashCardsStateApi.reject(id, actionComment);
            return flashCardsStateApi.publish(id, actionComment || undefined);
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["flash-card-states"]) });
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["flash-card-allowed-transitions", selectedCard?.id]) });
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["flash-card-transitions", selectedCard?.id]) });
            toast.success("Flash card workflow updated");
            setSelectedCard(null);
            setPendingAction(null);
            setComment("");
        },
        onError: (error) => toast.error(getErrorMessage(error)),
    });

    const allCards = cardsQuery.data?.items || [];
    const cards = stateFilter ? allCards.filter((card) => card.state === stateFilter) : allCards;
    const allowed = allowedQuery.data || [];
    const canSubmit = allowed.includes("in_review");
    const canApprove = allowed.includes("approved_one") || allowed.includes("approved_two");
    const canReject = allowed.includes("draft") && selectedCard?.state !== "draft";
    const canPublish = allowed.includes("published");
    const history = historyQuery.data || [];

    const confirmAction = () => {
        if (!selectedCard || !pendingAction) return;
        if (pendingAction === "reject" && !comment.trim()) {
            toast.error("Add a rejection reason before continuing");
            return;
        }
        actionMutation.mutate({
            id: selectedCard.id,
            action: pendingAction,
            comment: comment.trim(),
        });
    };

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Flash Cards"
                description="Manage flash card drafts, review workflow, and vocabulary library"
                icon={BookOpenCheck}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Flash Cards" },
                ]}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
                            {([
                                { key: "workflow", label: "Review Workflow" },
                                { key: "library", label: "Flash Cards Library" },
                            ] as const).map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setActiveTab(tab.key)}
                                    className={cn(
                                        "relative px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors",
                                        activeTab === tab.key
                                            ? "text-white"
                                            : "text-slate-600 hover:text-slate-900"
                                    )}
                                >
                                    {activeTab === tab.key && (
                                        <motion.span
                                            layoutId="flashcards-tab"
                                            className="absolute inset-0 rounded-lg bg-[#3525CD]"
                                            transition={transition}
                                        />
                                    )}
                                    <span className="relative z-10">{tab.label}</span>
                                </button>
                            ))}
                        </div>
                        {activeTab === "workflow" ? (
                            <Button
                                size="sm"
                                icon={Plus}
                                onClick={() => {
                                    setEditingStateCard(null);
                                    setStateForm({ title: "", question: "", answer: "" });
                                    setIsStateFormOpen(true);
                                }}
                            >
                                New Draft
                            </Button>
                        ) : (
                            <Button
                                size="sm"
                                icon={Plus}
                                onClick={() => {
                                    setEditingLibCard(null);
                                    setLibForm({
                                        vocabulary: "",
                                        definition: "",
                                        meaning: "",
                                        pronunciation: "",
                                        examplesText: "",
                                        imageUrl: "",
                                    });
                                    setLibImageFile(null);
                                    setIsLibModalOpen(true);
                                }}
                            >
                                New Flash Card
                            </Button>
                        )}
                    </div>
                }
            />

            {activeTab === "library" ? (
                <Card>
                    <CardBody>
                        {libQuery.isLoading ? (
                            <div className="flex h-40 items-center justify-center">
                                <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                            </div>
                        ) : libQuery.error ? (
                            <p className="text-sm text-red-600">Unable to load flash cards: {getErrorMessage(libQuery.error)}</p>
                        ) : (libQuery.data || []).length === 0 ? (
                            <p className="py-10 text-center text-sm text-slate-400">No flash cards found.</p>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {(libQuery.data || []).map((item) => (
                                    <div key={item.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <h3 className="font-semibold text-slate-800">{item.vocabulary}</h3>
                                                {item.pronunciation && (
                                                    <p className="text-xs text-slate-400">{item.pronunciation}</p>
                                                )}
                                            </div>
                                            <div className="flex gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => {
                                                        setEditingLibCard(item);
                                                        setLibForm({
                                                            vocabulary: item.vocabulary,
                                                            definition: item.definition,
                                                            meaning: item.meaning,
                                                            pronunciation: item.pronunciation || "",
                                                            examplesText: (item.examples || []).join("\n"),
                                                            imageUrl: item.image || "",
                                                        });
                                                        setLibImageFile(null);
                                                        setIsLibModalOpen(true);
                                                    }}
                                                >
                                                    <Edit2 size={14} />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-red-500 hover:bg-red-50"
                                                    onClick={() => setDeletingLibCard(item)}
                                                >
                                                    <Trash2 size={14} />
                                                </Button>
                                            </div>
                                        </div>
                                        <p className="text-xs text-slate-600">{item.definition}</p>
                                        <p className="text-xs font-medium text-indigo-700">{item.meaning}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardBody>
                </Card>
            ) : (
            <>

            <Card>
                <CardBody className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h2 className="font-semibold text-slate-800">Submissions</h2>
                        <p className="mt-1 text-sm text-slate-500">
                            {cardsQuery.data?.total ?? 0} total cards · select a card to view transitions and available actions
                        </p>
                    </div>
                    <div className="w-48">
                        <Select
                            options={[
                                { value: "", label: "All states" },
                                ...Object.entries(stateLabels).map(([value, label]) => ({
                                    value,
                                    label,
                                })),
                            ]}
                            value={stateFilter}
                            onChange={(val) => setStateFilter(val as FlashCardStateName | "")}
                            fullWidth
                        />
                    </div>
                </CardBody>
            </Card>

            <Card>
                {cardsQuery.isLoading ? (
                    <CardBody className="flex h-48 items-center justify-center">
                        <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                    </CardBody>
                ) : cardsQuery.error ? (
                    <CardBody className="text-sm text-red-600">
                        Unable to load flash cards: {getErrorMessage(cardsQuery.error)}
                    </CardBody>
                ) : cards.length === 0 ? (
                    <CardBody className="py-12 text-center text-sm text-slate-500">
                        No flash cards found for this state.
                    </CardBody>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {cards.map((card) => (
                            <button
                                type="button"
                                key={card.id}
                                onClick={() => {
                                    setSelectedCard(card);
                                    setPendingAction(null);
                                    setComment("");
                                }}
                                className="flex w-full flex-wrap items-start justify-between gap-4 p-5 text-left transition-colors hover:bg-slate-50"
                            >
                                <span className="min-w-0 flex-1">
                                    <span className="flex flex-wrap items-center gap-2">
                                        <span className="font-semibold text-slate-800">{card.title}</span>
                                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${stateClass(card.state)}`}>
                                            {stateLabels[card.state]}
                                        </span>
                                    </span>
                                    <span className="mt-2 block line-clamp-2 text-sm text-slate-600">{card.question}</span>
                                    <span className="mt-2 block text-xs text-slate-400">
                                        Submitted by {userName(card.createdBy)} · {formatDate(card.createdAt)}
                                    </span>
                                </span>
                                <span className="text-xs font-semibold text-indigo-600">Review details →</span>
                            </button>
                        ))}
                    </div>
                )}
                <CardBody className="flex items-center justify-between border-t border-slate-200">
                    <span className="text-xs text-slate-500">
                        {cardsQuery.data?.total ?? 0} cards
                    </span>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={offset === 0}
                            onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                        >
                            Previous
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={offset + PAGE_SIZE >= (cardsQuery.data?.total ?? 0)}
                            onClick={() => setOffset(offset + PAGE_SIZE)}
                        >
                            Next
                        </Button>
                    </div>
                </CardBody>
            </Card>

            <Modal
                isOpen={Boolean(selectedCard)}
                onClose={() => {
                    if (!actionMutation.isPending) {
                        setSelectedCard(null);
                        setPendingAction(null);
                    }
                }}
                title={selectedCard?.title || "Review flash card"}
                size="xl"
            >
                {selectedCard && (
                    <div className="space-y-5">
                        {/* 5-step Workflow Progress Bar */}
                        {(() => {
                            const currentStepIdx = WORKFLOW_STEPS.indexOf(selectedCard.state);
                            return (
                                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                                    <div className="grid grid-cols-5 gap-2">
                                        {WORKFLOW_STEPS.map((stepKey, idx) => {
                                            const isCompleted = idx < currentStepIdx;
                                            const isCurrent = idx === currentStepIdx;
                                            return (
                                                <div key={stepKey} className="flex flex-col items-center text-center gap-1.5">
                                                    <div className="flex items-center w-full">
                                                        <div
                                                            className={cn(
                                                                "h-1.5 flex-1 rounded-full transition-colors",
                                                                idx === 0 ? "opacity-0" : idx <= currentStepIdx ? "bg-[#3525CD]" : "bg-slate-200"
                                                            )}
                                                        />
                                                        <div
                                                            className={cn(
                                                                "h-6 w-6 shrink-0 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors",
                                                                isCurrent
                                                                    ? "bg-[#3525CD] text-white ring-4 ring-[#3525CD]/15"
                                                                    : isCompleted
                                                                      ? "bg-emerald-600 text-white"
                                                                      : "bg-slate-200 text-slate-500"
                                                            )}
                                                        >
                                                            {isCompleted ? <Check size={12} /> : idx + 1}
                                                        </div>
                                                        <div
                                                            className={cn(
                                                                "h-1.5 flex-1 rounded-full transition-colors",
                                                                idx === WORKFLOW_STEPS.length - 1 ? "opacity-0" : idx < currentStepIdx ? "bg-[#3525CD]" : "bg-slate-200"
                                                            )}
                                                        />
                                                    </div>
                                                    <span
                                                        className={cn(
                                                            "text-[10px] font-semibold leading-tight",
                                                            isCurrent ? "text-[#3525CD]" : isCompleted ? "text-slate-700" : "text-slate-400"
                                                        )}
                                                    >
                                                        {stateLabels[stepKey]}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })()}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${stateClass(selectedCard.state)}`}>
                                {stateLabels[selectedCard.state]}
                            </span>
                            <span className="text-xs text-slate-500">
                                Submitted by {userName(selectedCard.createdBy)}
                            </span>
                        </div>
                        <div className="space-y-3 rounded-xl bg-slate-50 p-4">
                            <div>
                                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-400">Question</h3>
                                <p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{selectedCard.question}</p>
                            </div>
                            <div>
                                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-400">Answer</h3>
                                <p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{selectedCard.answer}</p>
                            </div>
                        </div>

                        <section>
                            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">
                                <Clock3 size={15} /> Workflow history
                            </h3>
                            {historyQuery.isLoading ? (
                                <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
                            ) : historyQuery.error ? (
                                <p className="text-xs text-red-600">Unable to load transitions: {getErrorMessage(historyQuery.error)}</p>
                            ) : history.length === 0 ? (
                                <p className="text-xs text-slate-500">No transitions recorded.</p>
                            ) : (
                                <div className="space-y-2">
                                    {history.map((transition) => (
                                        <div key={transition.id} className="rounded-lg border border-slate-200 p-3">
                                            <div className="flex flex-wrap justify-between gap-2 text-xs">
                                                <span className="font-medium text-slate-700">
                                                    {stateLabels[transition.fromState]} → {stateLabels[transition.toState]}
                                                </span>
                                                <span className="text-slate-400">{formatDate(transition.transitionedAt)}</span>
                                            </div>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {userName(transition.transitionedBy)}
                                                {transition.comment ? ` · ${transition.comment}` : ""}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                        {allowedQuery.error && (
                            <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700">
                                Unable to load available actions: {getErrorMessage(allowedQuery.error)}
                            </p>
                        )}
                        {allowedQuery.isLoading ? (
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                                <Loader2 size={14} className="animate-spin" /> Checking allowed actions...
                            </div>
                        ) : (
                            <div className="space-y-3 border-t border-slate-200 pt-4">
                                {pendingAction ? (
                                    <>
                                        <p className="text-sm font-semibold text-slate-800">
                                            {pendingAction === "approve" ? "Approve" : pendingAction === "reject" ? "Reject" : "Publish"} this card?
                                        </p>
                                        <textarea
                                            value={comment}
                                            onChange={(event) => setComment(event.target.value)}
                                            rows={3}
                                            placeholder={pendingAction === "reject" ? "Rejection reason (required)" : "Optional review comment"}
                                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                        />
                                        <div className="flex justify-end gap-2">
                                            <Button variant="ghost" onClick={() => setPendingAction(null)} disabled={actionMutation.isPending}>
                                                Back
                                            </Button>
                                            <Button
                                                variant={pendingAction === "reject" ? "danger" : "primary"}
                                                isLoading={actionMutation.isPending}
                                                disabled={pendingAction === "reject" && !comment.trim()}
                                                onClick={confirmAction}
                                            >
                                                Confirm {pendingAction}
                                            </Button>
                                        </div>
                                    </>
                                ) : (
                                    <div className="flex flex-wrap justify-end gap-2">
                                        {selectedCard.state === "draft" && (
                                            <Button
                                                variant="outline"
                                                icon={Edit2}
                                                onClick={() => {
                                                    setEditingStateCard(selectedCard);
                                                    setStateForm({
                                                        title: selectedCard.title,
                                                        question: selectedCard.question,
                                                        answer: selectedCard.answer,
                                                    });
                                                    setIsStateFormOpen(true);
                                                }}
                                            >
                                                Edit Draft
                                            </Button>
                                        )}
                                        {canSubmit && (
                                            <Button
                                                icon={Send}
                                                onClick={() => setPendingAction("submit")}
                                            >
                                                Submit for Review
                                            </Button>
                                        )}
                                        {canReject && (
                                            <Button
                                                variant="outline"
                                                icon={RotateCcw}
                                                onClick={() => setPendingAction("reject")}
                                            >
                                                Reject
                                            </Button>
                                        )}
                                        {canApprove && (
                                            <Button
                                                variant="outline"
                                                icon={Check}
                                                onClick={() => setPendingAction("approve")}
                                            >
                                                Approve
                                            </Button>
                                        )}
                                        {canPublish && (
                                            <Button
                                                icon={Send}
                                                onClick={() => setPendingAction("publish")}
                                            >
                                                Publish
                                            </Button>
                                        )}
                                        {!canApprove && !canReject && !canPublish && (
                                            <p className="text-xs text-slate-500">No transitions are currently available.</p>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </Modal>
            </>
            )}

            <Modal
                isOpen={isStateFormOpen}
                onClose={() => setIsStateFormOpen(false)}
                title={editingStateCard ? "Edit Flash Card Draft" : "New Flash Card Draft"}
            >
                <div className="space-y-4">
                    <Input
                        label="Title"
                        value={stateForm.title}
                        onChange={(e) => setStateForm({ ...stateForm, title: e.target.value })}
                        fullWidth
                        required
                    />
                    <Input
                        label="Question"
                        value={stateForm.question}
                        onChange={(e) => setStateForm({ ...stateForm, question: e.target.value })}
                        fullWidth
                        required
                    />
                    <Input
                        label="Answer"
                        value={stateForm.answer}
                        onChange={(e) => setStateForm({ ...stateForm, answer: e.target.value })}
                        fullWidth
                        required
                    />
                    <div className="flex justify-end gap-2 pt-2">
                        <Button variant="ghost" onClick={() => setIsStateFormOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            isLoading={saveStateMutation.isPending}
                            disabled={!stateForm.title.trim() || !stateForm.question.trim() || !stateForm.answer.trim()}
                            onClick={() => saveStateMutation.mutate()}
                        >
                            {editingStateCard ? "Save Draft" : "Create Draft"}
                        </Button>
                    </div>
                </div>
            </Modal>

            <Modal
                isOpen={isLibModalOpen}
                onClose={() => setIsLibModalOpen(false)}
                title={editingLibCard ? "Edit Flash Card" : "New Flash Card"}
            >
                <div className="space-y-3">
                    <Input
                        label="Vocabulary"
                        value={libForm.vocabulary}
                        onChange={(e) => setLibForm({ ...libForm, vocabulary: e.target.value })}
                        fullWidth
                        required
                    />
                    <Input
                        label="Definition"
                        value={libForm.definition}
                        onChange={(e) => setLibForm({ ...libForm, definition: e.target.value })}
                        fullWidth
                        required
                    />
                    <Input
                        label="Meaning"
                        value={libForm.meaning}
                        onChange={(e) => setLibForm({ ...libForm, meaning: e.target.value })}
                        fullWidth
                        required
                    />
                    <Input
                        label="Pronunciation (optional)"
                        value={libForm.pronunciation}
                        onChange={(e) => setLibForm({ ...libForm, pronunciation: e.target.value })}
                        fullWidth
                    />
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Examples (one per line)
                        </label>
                        <textarea
                            rows={3}
                            value={libForm.examplesText}
                            onChange={(e) => setLibForm({ ...libForm, examplesText: e.target.value })}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                        />
                    </div>
                    {!editingLibCard && (
                        <>
                            <Input
                                label="Image URL (or upload file below)"
                                value={libForm.imageUrl}
                                onChange={(e) => setLibForm({ ...libForm, imageUrl: e.target.value })}
                                fullWidth
                            />
                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">
                                    Upload Image
                                </label>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => setLibImageFile(e.target.files?.[0] || null)}
                                    className="text-xs text-slate-600"
                                />
                            </div>
                        </>
                    )}
                    <div className="flex justify-end gap-2 pt-2">
                        <Button variant="ghost" onClick={() => setIsLibModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            isLoading={saveLibMutation.isPending}
                            disabled={!libForm.vocabulary.trim() || !libForm.definition.trim() || !libForm.meaning.trim()}
                            onClick={() => saveLibMutation.mutate()}
                        >
                            {editingLibCard ? "Save Changes" : "Create Card"}
                        </Button>
                    </div>
                </div>
            </Modal>

            <ConfirmDeleteModal
                isOpen={!!deletingLibCard}
                onClose={() => setDeletingLibCard(null)}
                onConfirm={async () => {
                    if (!deletingLibCard) return;
                    await deleteLibMutation.mutateAsync(deletingLibCard.id);
                    setDeletingLibCard(null);
                }}
                title="Delete Flash Card"
                message={`Are you sure you want to delete "${deletingLibCard?.vocabulary}"?`}
                isLoading={deleteLibMutation.isPending}
            />
        </PageWrapper>
    );
}

"use client";


import { projectQueryKey } from "@/lib/query-keys";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpenCheck, Check, Clock3, Loader2, RotateCcw, Send } from "lucide-react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button, Card, CardBody, Modal } from "@/components/ui";
import {
    flashCardsStateApi,
    type FlashCardStateItem,
    type FlashCardStateName,
    type FlashCardTransition,
} from "@/lib/api/flash-cards-state.api";
import { toast } from "@/lib/toast";
import { formatDate } from "@/lib/utils";

type ReviewAction = "approve" | "reject" | "publish";
const PAGE_SIZE = 50;

const stateLabels: Record<FlashCardStateName, string> = {
    draft: "Draft",
    in_review: "In review",
    approved_one: "First approval",
    approved_two: "Ready to publish",
    published: "Published",
};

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
    const [offset, setOffset] = useState(0);
    const [stateFilter, setStateFilter] = useState<FlashCardStateName | "">("");
    const [selectedCard, setSelectedCard] = useState<FlashCardStateItem | null>(null);
    const [pendingAction, setPendingAction] = useState<ReviewAction | null>(null);
    const [comment, setComment] = useState("");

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

    const actionMutation = useMutation({
        mutationFn: async ({ id, action, comment: actionComment }: {
            id: string;
            action: ReviewAction;
            comment: string;
        }) => {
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
                title="Flash Card Review"
                description="Review submissions and progress flash cards through approval and publishing"
                icon={BookOpenCheck}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Flash Card Review" },
                ]}
            />

            <Card>
                <CardBody className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h2 className="font-semibold text-slate-800">Submissions</h2>
                        <p className="mt-1 text-sm text-slate-500">
                            {cardsQuery.data?.total ?? 0} total cards · select a card to view transitions and available actions
                        </p>
                    </div>
                    <select
                        value={stateFilter}
                        onChange={(event) => setStateFilter(event.target.value as FlashCardStateName | "")}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
                    >
                        <option value="">All states</option>
                        {Object.entries(stateLabels).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                        ))}
                    </select>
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
                <CardBody className="flex items-center justify-between border-t border-slate-100">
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
                                        <div key={transition.id} className="rounded-lg border border-slate-100 p-3">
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
                            <div className="space-y-3 border-t border-slate-100 pt-4">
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
        </PageWrapper>
    );
}

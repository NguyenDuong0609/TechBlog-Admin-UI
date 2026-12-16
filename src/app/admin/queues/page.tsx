"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, ChevronDown, Code2, Loader2, RefreshCw, Search } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { transition } from "@/motion/transitions";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody, Input, Select } from "@/components/ui";
import { queuesApi, type QueueName } from "@/lib/api/queues.api";
import { projectQueryKey } from "@/lib/query-keys";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const QUEUES: QueueName[] = ["email-queue", "image-queue", "notification-queue"];

const METRIC_LABELS: Record<string, string> = {
    waiting: "Waiting",
    active: "Active",
    completed: "Completed",
    failed: "Failed",
    delayed: "Delayed",
    paused: "Paused",
};

function formatMetricName(key: string): string {
    return METRIC_LABELS[key] || key.replace(/([A-Z])/g, " $1").replace(/[_-]/g, " ");
}

function renderStatusEntries(data: Record<string, unknown>) {
    const entries = Object.entries(data).filter(([, v]) => typeof v !== "object" || v === null);
    const nested = Object.entries(data).filter(([, v]) => typeof v === "object" && v !== null);

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {entries.map(([k, v]) => (
                <div key={k} className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        {formatMetricName(k)}
                    </span>
                    <span className="mt-0.5 block text-sm font-semibold text-slate-800 break-all tabular-nums">
                        {String(v)}
                    </span>
                </div>
            ))}
            {nested.map(([k, v]) => {
                const sub = v as Record<string, unknown>;
                const subStatus = sub.status ?? sub.state;
                return (
                    <div key={k} className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                            {formatMetricName(k)}
                        </span>
                        <div className="mt-1 flex items-center gap-2">
                            {subStatus !== undefined ? (
                                <Badge
                                    variant={
                                        String(subStatus).toLowerCase() === "ok" ||
                                        String(subStatus).toLowerCase() === "up" ||
                                        String(subStatus).toLowerCase() === "connected"
                                            ? "success"
                                            : "warning"
                                    }
                                    size="sm"
                                    dot
                                >
                                    {String(subStatus)}
                                </Badge>
                            ) : (
                                <span className="text-xs font-mono text-slate-600 truncate">
                                    {JSON.stringify(v)}
                                </span>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

export default function QueuesAndHealthPage() {
    const [selectedQueue, setSelectedQueue] = useState<QueueName>("email-queue");
    const [jobIdInput, setJobIdInput] = useState("");
    const [jobResult, setJobResult] = useState<Record<string, unknown> | null>(null);
    const [lookingUpJob, setLookingUpJob] = useState(false);
    const [showHealthJson, setShowHealthJson] = useState(false);
    const [showJobJson, setShowJobJson] = useState(false);

    const healthQuery = useQuery({
        queryKey: projectQueryKey(["system", "health"]),
        queryFn: async () => (await queuesApi.getHealth()).data,
    });

    const queuesQuery = useQuery({
        queryKey: projectQueryKey(["system", "queues"]),
        queryFn: async () => {
            const results = await Promise.all(
                QUEUES.map(async (name) => {
                    try {
                        const res = await queuesApi.getQueueStatus(name);
                        return { name, data: res.data, error: null as string | null };
                    } catch (err) {
                        return {
                            name,
                            data: null,
                            error: err instanceof Error ? err.message : "Failed to load",
                        };
                    }
                }),
            );
            return results;
        },
        refetchInterval: 15000,
    });

    const handleJobLookup = async () => {
        if (!jobIdInput.trim()) return;
        setLookingUpJob(true);
        try {
            const res = await queuesApi.getJobStatus(selectedQueue, jobIdInput.trim());
            setJobResult(res.data);
            setShowJobJson(false);
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Job not found");
            setJobResult(null);
        } finally {
            setLookingUpJob(false);
        }
    };

    const healthRecord = healthQuery.data as unknown as Record<string, unknown> | undefined;

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Queue & Health Monitor"
                description="Monitor BullMQ background queues, inspect jobs, and check DB/Redis health"
                icon={Activity}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Queue & Health" },
                ]}
                actions={
                    <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
                            </span>
                            Auto-refresh 15s
                        </span>
                        <Button
                            size="sm"
                            variant="secondary"
                            icon={RefreshCw}
                            onClick={() => {
                                healthQuery.refetch();
                                queuesQuery.refetch();
                            }}
                        >
                            Refresh
                        </Button>
                    </div>
                }
            />

            <Card>
                <CardBody className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold text-slate-800">System Health</h2>
                            <Badge variant={healthQuery.data?.status === "ok" ? "success" : "warning"} dot>
                                {healthQuery.data?.status || (healthQuery.isLoading ? "Checking..." : "Unknown")}
                            </Badge>
                        </div>
                        {healthRecord && (
                            <Button
                                size="sm"
                                variant="ghost"
                                icon={Code2}
                                onClick={() => setShowHealthJson((v) => !v)}
                                className="text-xs text-slate-500"
                            >
                                View Raw JSON
                                <ChevronDown
                                    size={14}
                                    className={cn("ml-1 transition-transform", showHealthJson && "rotate-180")}
                                />
                            </Button>
                        )}
                    </div>
                    {healthQuery.isLoading ? (
                        <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                    ) : healthQuery.error ? (
                        <p className="text-xs text-red-600">{(healthQuery.error as Error).message}</p>
                    ) : healthRecord ? (
                        <>
                            {renderStatusEntries(healthRecord)}
                            <AnimatePresence initial={false}>
                                {showHealthJson && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: "auto", opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={transition}
                                        className="overflow-hidden"
                                    >
                                        <pre className="max-h-48 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                                            {JSON.stringify(healthQuery.data, null, 2)}
                                        </pre>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </>
                    ) : null}
                </CardBody>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(queuesQuery.data || QUEUES.map((name) => ({ name, data: null, error: null }))).map((q) => {
                    const failedCount = q.data ? Number((q.data as Record<string, unknown>).failed ?? 0) : 0;
                    const hasFailed = failedCount > 0;
                    return (
                        <Card key={q.name} className={cn(hasFailed && "border-red-200")}>
                            <CardBody className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <h3 className="font-semibold text-slate-800 font-mono text-sm">{q.name}</h3>
                                    <Badge variant={q.error ? "danger" : hasFailed ? "warning" : "primary"} size="sm" dot>
                                        {q.error ? "Error" : hasFailed ? `${failedCount} Failed` : "Active"}
                                    </Badge>
                                </div>
                                {q.error ? (
                                    <p className="text-xs text-red-600">{q.error}</p>
                                ) : q.data ? (
                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                        {Object.entries(q.data).map(([k, v]) => {
                                            const isFailedMetric = k === "failed" && Number(v) > 0;
                                            return (
                                                <div
                                                    key={k}
                                                    className={cn(
                                                        "p-2.5 rounded-lg border",
                                                        isFailedMetric
                                                            ? "bg-red-50 border-red-200 text-red-700"
                                                            : "bg-slate-50 border-slate-100",
                                                    )}
                                                >
                                                    <span
                                                        className={cn(
                                                            "block text-[11px] font-medium capitalize",
                                                            isFailedMetric ? "text-red-600" : "text-slate-400",
                                                        )}
                                                    >
                                                        {formatMetricName(k)}
                                                    </span>
                                                    <span
                                                        className={cn(
                                                            "font-bold text-sm tabular-nums",
                                                            isFailedMetric ? "text-red-700" : "text-slate-800",
                                                        )}
                                                    >
                                                        {String(v)}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                                )}
                            </CardBody>
                        </Card>
                    );
                })}
            </div>

            <Card>
                <CardBody className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-semibold text-slate-800">Inspect Job by ID</h2>
                        {jobResult && (
                            <Button
                                size="sm"
                                variant="ghost"
                                icon={Code2}
                                onClick={() => setShowJobJson((v) => !v)}
                                className="text-xs text-slate-500"
                            >
                                View Raw JSON
                                <ChevronDown
                                    size={14}
                                    className={cn("ml-1 transition-transform", showJobJson && "rotate-180")}
                                />
                            </Button>
                        )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                        <Select
                            label="Queue"
                            options={QUEUES.map((q) => ({ value: q, label: q }))}
                            value={selectedQueue}
                            onChange={(val) => setSelectedQueue(val as QueueName)}
                            fullWidth
                        />
                        <Input
                            label="Job ID"
                            placeholder="e.g. 1"
                            value={jobIdInput}
                            onChange={(e) => setJobIdInput(e.target.value)}
                            fullWidth
                        />
                        <Button
                            icon={Search}
                            isLoading={lookingUpJob}
                            disabled={!jobIdInput.trim()}
                            onClick={handleJobLookup}
                        >
                            Lookup Job
                        </Button>
                    </div>
                    {jobResult && (
                        <div className="space-y-3 pt-2">
                            {renderStatusEntries(jobResult)}
                            <AnimatePresence initial={false}>
                                {showJobJson && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: "auto", opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={transition}
                                        className="overflow-hidden"
                                    >
                                        <pre className="max-h-72 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                                            {JSON.stringify(jobResult, null, 2)}
                                        </pre>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    )}
                </CardBody>
            </Card>
        </PageWrapper>
    );
}

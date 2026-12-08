"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, Loader2, RefreshCw, Search } from "lucide-react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody, Input, Select } from "@/components/ui";
import { queuesApi, type QueueName } from "@/lib/api/queues.api";
import { projectQueryKey } from "@/lib/query-keys";
import { toast } from "@/lib/toast";

const QUEUES: QueueName[] = ["email-queue", "image-queue", "notification-queue"];

export default function QueuesAndHealthPage() {
    const [selectedQueue, setSelectedQueue] = useState<QueueName>("email-queue");
    const [jobIdInput, setJobIdInput] = useState("");
    const [jobResult, setJobResult] = useState<Record<string, unknown> | null>(null);
    const [lookingUpJob, setLookingUpJob] = useState(false);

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
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Job not found");
            setJobResult(null);
        } finally {
            setLookingUpJob(false);
        }
    };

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
                }
            />

            <Card>
                <CardBody className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-semibold text-slate-800">System Health (`/health`)</h2>
                        <Badge variant={healthQuery.data?.status === "ok" ? "success" : "warning"}>
                            {healthQuery.data?.status || (healthQuery.isLoading ? "Checking..." : "Unknown")}
                        </Badge>
                    </div>
                    {healthQuery.isLoading ? (
                        <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                    ) : healthQuery.error ? (
                        <p className="text-xs text-red-600">{(healthQuery.error as Error).message}</p>
                    ) : (
                        <pre className="max-h-48 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                            {JSON.stringify(healthQuery.data, null, 2)}
                        </pre>
                    )}
                </CardBody>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(queuesQuery.data || QUEUES.map((name) => ({ name, data: null, error: null }))).map((q) => (
                    <Card key={q.name}>
                        <CardBody className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h3 className="font-semibold text-slate-800 font-mono text-sm">{q.name}</h3>
                                <Badge variant={q.error ? "danger" : "primary"} size="sm">
                                    {q.error ? "Error" : "Active"}
                                </Badge>
                            </div>
                            {q.error ? (
                                <p className="text-xs text-red-600">{q.error}</p>
                            ) : q.data ? (
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                    {Object.entries(q.data).map(([k, v]) => (
                                        <div key={k} className="p-2 rounded bg-slate-50 border border-slate-100">
                                            <span className="text-slate-400 block">{k}</span>
                                            <span className="font-semibold text-slate-800">{String(v)}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                            )}
                        </CardBody>
                    </Card>
                ))}
            </div>

            <Card>
                <CardBody className="space-y-4">
                    <h2 className="text-base font-semibold text-slate-800">Inspect Job by ID</h2>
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
                        <pre className="max-h-72 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                            {JSON.stringify(jobResult, null, 2)}
                        </pre>
                    )}
                </CardBody>
            </Card>
        </PageWrapper>
    );
}


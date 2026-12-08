"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Eye, Loader2, Radio, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody, Modal } from "@/components/ui";
import { furnitureApi } from "../api";
import { formatDateTime } from "../format";
import { projectQueryKey } from "@/lib/query-keys";

interface MessageLogItem {
    id?: number;
    messageId: string;
    queue?: string;
    pattern?: string;
    status?: string;
    createdAt?: string;
}

export default function FurnitureMessageMonitoringPage() {
    const [tab, setTab] = useState<"dashboard" | "messages" | "flows">("dashboard");
    const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);

    const dashboardQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "msg-mon", "dashboard"]),
        queryFn: async () => (await furnitureApi.messageMonitoring.dashboard()).data,
    });

    const summaryQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "msg-mon", "summary"]),
        queryFn: async () => (await furnitureApi.messageMonitoring.summary()).data,
    });

    const flowsQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "msg-mon", "flows"]),
        queryFn: async () => (await furnitureApi.messageMonitoring.flows()).data,
        enabled: tab === "flows",
    });

    const messagesQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "msg-mon", "messages"]),
        queryFn: async () => {
            const res = await furnitureApi.messageMonitoring.messages({ page: 1, limit: 50 });
            const d = res.data as unknown;
            if (Array.isArray(d)) return d as MessageLogItem[];
            if (d && typeof d === "object" && "data" in d) return (d as { data: MessageLogItem[] }).data;
            if (d && typeof d === "object" && "items" in d) return (d as { items: MessageLogItem[] }).items;
            return [];
        },
        enabled: tab === "messages",
    });

    const detailQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "msg-mon", "detail", selectedMessageId]),
        queryFn: async () => (await furnitureApi.messageMonitoring.messageDetail(selectedMessageId!)).data,
        enabled: Boolean(selectedMessageId),
    });

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="RabbitMQ Message Monitor"
                description="Inspect RabbitMQ message processing dashboard, flows, and event logs"
                icon={Radio}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/orders" },
                    { label: "Message Monitor" },
                ]}
                actions={
                    <div className="flex items-center gap-2">
                        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                            {(["dashboard", "messages", "flows"] as const).map((t) => (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => setTab(t)}
                                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition capitalize ${
                                        tab === t ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"
                                    }`}
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                        <Button
                            size="sm"
                            variant="secondary"
                            icon={RefreshCw}
                            onClick={() => {
                                dashboardQuery.refetch();
                                summaryQuery.refetch();
                                if (tab === "messages") messagesQuery.refetch();
                                if (tab === "flows") flowsQuery.refetch();
                            }}
                        >
                            Refresh
                        </Button>
                    </div>
                }
            />

            {tab === "dashboard" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card>
                        <CardBody className="space-y-3">
                            <h2 className="text-base font-semibold text-slate-800">Dashboard</h2>
                            {dashboardQuery.isLoading ? (
                                <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                            ) : (
                                <pre className="max-h-96 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                                    {JSON.stringify(dashboardQuery.data, null, 2)}
                                </pre>
                            )}
                        </CardBody>
                    </Card>
                    <Card>
                        <CardBody className="space-y-3">
                            <h2 className="text-base font-semibold text-slate-800">Summary</h2>
                            {summaryQuery.isLoading ? (
                                <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                            ) : (
                                <pre className="max-h-96 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                                    {JSON.stringify(summaryQuery.data, null, 2)}
                                </pre>
                            )}
                        </CardBody>
                    </Card>
                </div>
            )}

            {tab === "flows" && (
                <Card>
                    <CardBody className="space-y-3">
                        <h2 className="text-base font-semibold text-slate-800">Message Flows</h2>
                        {flowsQuery.isLoading ? (
                            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                        ) : (
                            <pre className="max-h-[500px] overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                                {JSON.stringify(flowsQuery.data, null, 2)}
                            </pre>
                        )}
                    </CardBody>
                </Card>
            )}

            {tab === "messages" && (
                <Card>
                    <CardBody>
                        {messagesQuery.isLoading ? (
                            <div className="flex h-40 items-center justify-center">
                                <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                            </div>
                        ) : (messagesQuery.data || []).length === 0 ? (
                            <p className="py-10 text-center text-sm text-slate-400">No message logs found.</p>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {(messagesQuery.data || []).map((m) => (
                                    <div key={m.messageId} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono font-semibold text-slate-800">{m.messageId}</span>
                                                {m.status && (
                                                    <Badge variant={m.status === "PROCESSED" || m.status === "COMPLETED" ? "success" : "info"} size="sm">
                                                        {m.status}
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="text-xs text-slate-500">
                                                {m.queue || m.pattern || "RabbitMQ"}
                                                {m.createdAt ? ` · ${formatDateTime(m.createdAt)}` : ""}
                                            </p>
                                        </div>
                                        <Button size="sm" variant="ghost" icon={Eye} onClick={() => setSelectedMessageId(m.messageId)}>
                                            Inspect
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardBody>
                </Card>
            )}

            <Modal
                isOpen={Boolean(selectedMessageId)}
                onClose={() => setSelectedMessageId(null)}
                title={`Message ${selectedMessageId}`}
                size="lg"
            >
                {detailQuery.isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                ) : (
                    <pre className="max-h-96 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                        {JSON.stringify(detailQuery.data, null, 2)}
                    </pre>
                )}
            </Modal>
        </PageWrapper>
    );
}


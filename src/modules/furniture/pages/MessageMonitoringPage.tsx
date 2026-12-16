"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ChevronDown, Code2, Copy, Eye, Loader2, Radio, RefreshCw, Search } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { containerVariants, fadeInUp } from "@/motion/variants";
import { transition } from "@/motion/transitions";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody, DataTableCard, DataTableFooter, DataTableToolbar, Drawer, GlassStatCard, type GlassStatTone, Input, Select, Table, type TableColumn } from "@/components/ui";
import { furnitureApi } from "../api";
import { formatDateTime } from "../format";
import { projectQueryKey } from "@/lib/query-keys";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

interface MessageLogItem {
    id?: number;
    messageId: string;
    queue?: string;
    pattern?: string;
    status?: string;
    createdAt?: string;
}

function formatMetricLabel(key: string): string {
    return key
        .replace(/([A-Z])/g, " $1")
        .replace(/[_-]/g, " ")
        .replace(/^\w/, (c) => c.toUpperCase());
}

function statusBadgeVariant(status?: string): "success" | "danger" | "warning" | "info" | "default" {
    const upper = (status ?? "").toUpperCase();
    if (upper === "PROCESSED" || upper === "COMPLETED" || upper === "OK" || upper === "HEALTHY") return "success";
    if (upper === "FAILED" || upper === "ERROR") return "danger";
    if (upper === "PENDING" || upper === "RETRYING") return "warning";
    if (upper === "PROCESSING" || upper === "ACTIVE") return "info";
    return "default";
}

function MetricsGrid({ data }: { data: unknown }) {
    if (!data || typeof data !== "object") {
        return <p className="text-sm text-slate-400">No metrics data available.</p>;
    }

    const entries = Object.entries(data as Record<string, unknown>);
    if (entries.length === 0) {
        return <p className="text-sm text-slate-400">No metrics recorded yet.</p>;
    }

    return (
        <motion.div
            variants={containerVariants}
            initial="initial"
            animate="animate"
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
            {entries.map(([key, val], idx) => {
                const isStatusKey = key.toLowerCase().includes("status") || key.toLowerCase().includes("state");
                const isErrorKey = key.toLowerCase().includes("fail") || key.toLowerCase().includes("error") || key.toLowerCase().includes("dlq");
                const tones: GlassStatTone[] = ["indigo", "emerald", "amber", "sky"];
                const tone: GlassStatTone = isErrorKey ? "rose" : tones[idx % tones.length];

                if (typeof val === "object" && val !== null) {
                    return (
                        <motion.div
                            key={key}
                            variants={fadeInUp}
                            className="rounded-2xl border border-slate-300 bg-white/85 backdrop-blur-md p-4 shadow-sm"
                        >
                            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                                {formatMetricLabel(key)}
                            </span>
                            <div className="mt-2 space-y-1 text-xs">
                                {Object.entries(val as Record<string, unknown>).map(([subK, subV]) => (
                                    <div key={subK} className="flex items-center justify-between gap-2">
                                        <span className="text-slate-600">{formatMetricLabel(subK)}</span>
                                        <span className="font-bold text-slate-900 tabular-nums">{String(subV)}</span>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    );
                }

                return (
                    <motion.div key={key} variants={fadeInUp}>
                        <GlassStatCard
                            label={formatMetricLabel(key)}
                            value={
                                isStatusKey ? (
                                    <Badge variant={statusBadgeVariant(String(val))} size="sm" dot>
                                        {String(val)}
                                    </Badge>
                                ) : (
                                    String(val ?? "—")
                                )
                            }
                            icon={Radio}
                            tone={tone}
                            footer="Queue telemetry"
                        />
                    </motion.div>
                );
            })}
        </motion.div>
    );
}

export default function FurnitureMessageMonitoringPage() {
    const [tab, setTab] = useState<"dashboard" | "messages" | "flows">("dashboard");
    const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [showDashboardRaw, setShowDashboardRaw] = useState(false);
    const [showSummaryRaw, setShowSummaryRaw] = useState(false);
    const [showFlowsRaw, setShowFlowsRaw] = useState(false);
    const [showDetailRaw, setShowDetailRaw] = useState(false);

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

    const messages = useMemo(() => messagesQuery.data || [], [messagesQuery.data]);
    const statusOptions = useMemo(() => {
        const unique = Array.from(new Set(messages.map((m) => m.status).filter(Boolean) as string[]));
        return [
            { value: "all", label: "All statuses" },
            ...unique.map((s) => ({ value: s, label: s })),
        ];
    }, [messages]);

    const filteredMessages = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return messages.filter((m) => {
            if (statusFilter !== "all" && m.status !== statusFilter) return false;
            if (!q) return true;
            return (
                m.messageId.toLowerCase().includes(q) ||
                (m.queue ?? "").toLowerCase().includes(q) ||
                (m.pattern ?? "").toLowerCase().includes(q)
            );
        });
    }, [messages, searchQuery, statusFilter]);

    const flowsList = useMemo<Array<Record<string, unknown>>>(() => {
        const raw = flowsQuery.data as unknown;
        if (Array.isArray(raw)) return raw as Array<Record<string, unknown>>;
        if (raw && typeof raw === "object") {
            if ("flows" in raw && Array.isArray((raw as { flows: unknown[] }).flows)) {
                return (raw as { flows: Array<Record<string, unknown>> }).flows;
            }
            if ("data" in raw && Array.isArray((raw as { data: unknown[] }).data)) {
                return (raw as { data: Array<Record<string, unknown>> }).data;
            }
            return Object.entries(raw as Record<string, unknown>).map(([key, val]) =>
                typeof val === "object" && val !== null
                    ? { name: key, ...(val as Record<string, unknown>) }
                    : { name: key, value: val },
            );
        }
        return [];
    }, [flowsQuery.data]);

    const messageColumns: TableColumn<MessageLogItem>[] = [
        {
            key: "messageId",
            header: "Message ID",
            render: (val) => (
                <span className="font-mono text-xs font-semibold text-slate-800">{String(val)}</span>
            ),
        },
        {
            key: "queue",
            header: "Queue",
            render: (val) => <span className="text-xs font-medium text-slate-700">{String(val || "—")}</span>,
        },
        {
            key: "pattern",
            header: "Pattern",
            render: (val) => (
                <span className="font-mono text-xs text-slate-600">{String(val || "—")}</span>
            ),
        },
        {
            key: "status",
            header: "Status",
            render: (val) =>
                val ? (
                    <Badge variant={statusBadgeVariant(String(val))} size="sm" dot>
                        {String(val)}
                    </Badge>
                ) : (
                    <span className="text-slate-400">—</span>
                ),
        },
        {
            key: "createdAt",
            header: "Created",
            render: (val) => (
                <span className="text-xs text-slate-500 tabular-nums">
                    {val ? formatDateTime(String(val)) : "—"}
                </span>
            ),
        },
        {
            key: "actions",
            header: "",
            width: "90px",
            align: "right",
            render: (_, row) => (
                <Button
                    size="sm"
                    variant="ghost"
                    icon={Eye}
                    onClick={() => {
                        setShowDetailRaw(false);
                        setSelectedMessageId(row.messageId);
                    }}
                >
                    Inspect
                </Button>
            ),
        },
    ];

    const detailObj = detailQuery.data as unknown as MessageLogItem | undefined;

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
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
                            {(["dashboard", "messages", "flows"] as const).map((t) => (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => setTab(t)}
                                    className={cn(
                                        "relative px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors capitalize",
                                        tab === t ? "text-white" : "text-slate-600 hover:text-slate-900",
                                    )}
                                >
                                    {tab === t && (
                                        <motion.span
                                            layoutId="msg-mon-tab"
                                            className="absolute inset-0 rounded-lg bg-[#3525CD]"
                                            transition={transition}
                                        />
                                    )}
                                    <span className="relative z-10">{t}</span>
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

            <AnimatePresence mode="wait">
                {tab === "dashboard" && (
                    <motion.div
                        key="msg-tab-dashboard"
                        variants={fadeInUp}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
                    >
                        <Card>
                            <CardBody className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-base font-semibold text-slate-800">Dashboard</h2>
                                    {Boolean(dashboardQuery.data) && (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            icon={Code2}
                                            onClick={() => setShowDashboardRaw((v) => !v)}
                                            className="text-xs text-slate-500"
                                        >
                                            View Raw JSON
                                            <ChevronDown
                                                size={14}
                                                className={cn("ml-1 transition-transform", showDashboardRaw && "rotate-180")}
                                            />
                                        </Button>
                                    )}
                                </div>
                                {dashboardQuery.isLoading ? (
                                    <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                                ) : (
                                    <>
                                        <MetricsGrid data={dashboardQuery.data} />
                                        <AnimatePresence initial={false}>
                                            {showDashboardRaw && (
                                                <motion.div
                                                    initial={{ height: 0, opacity: 0 }}
                                                    animate={{ height: "auto", opacity: 1 }}
                                                    exit={{ height: 0, opacity: 0 }}
                                                    transition={transition}
                                                    className="overflow-hidden"
                                                >
                                                    <pre className="max-h-72 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                                                        {JSON.stringify(dashboardQuery.data, null, 2)}
                                                    </pre>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </>
                                )}
                            </CardBody>
                        </Card>

                        <Card>
                            <CardBody className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-base font-semibold text-slate-800">Summary</h2>
                                    {Boolean(summaryQuery.data) && (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            icon={Code2}
                                            onClick={() => setShowSummaryRaw((v) => !v)}
                                            className="text-xs text-slate-500"
                                        >
                                            View Raw JSON
                                            <ChevronDown
                                                size={14}
                                                className={cn("ml-1 transition-transform", showSummaryRaw && "rotate-180")}
                                            />
                                        </Button>
                                    )}
                                </div>
                                {summaryQuery.isLoading ? (
                                    <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                                ) : (
                                    <>
                                        <MetricsGrid data={summaryQuery.data} />
                                        <AnimatePresence initial={false}>
                                            {showSummaryRaw && (
                                                <motion.div
                                                    initial={{ height: 0, opacity: 0 }}
                                                    animate={{ height: "auto", opacity: 1 }}
                                                    exit={{ height: 0, opacity: 0 }}
                                                    transition={transition}
                                                    className="overflow-hidden"
                                                >
                                                    <pre className="max-h-72 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                                                        {JSON.stringify(summaryQuery.data, null, 2)}
                                                    </pre>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </>
                                )}
                            </CardBody>
                        </Card>
                    </motion.div>
                )}

                {tab === "flows" && (
                    <motion.div
                        key="msg-tab-flows"
                        variants={fadeInUp}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                    >
                        <Card>
                            <CardBody className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-base font-semibold text-slate-800">Message Flows</h2>
                                    {Boolean(flowsQuery.data) && (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            icon={Code2}
                                            onClick={() => setShowFlowsRaw((v) => !v)}
                                            className="text-xs text-slate-500"
                                        >
                                            View Raw JSON
                                            <ChevronDown
                                                size={14}
                                                className={cn("ml-1 transition-transform", showFlowsRaw && "rotate-180")}
                                            />
                                        </Button>
                                    )}
                                </div>
                                {flowsQuery.isLoading ? (
                                    <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                                ) : flowsList.length === 0 ? (
                                    <p className="py-10 text-center text-sm text-slate-400">No message flows found.</p>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {flowsList.map((flow, idx) => {
                                            const queue = String(flow.queue ?? flow.name ?? `Flow #${idx + 1}`);
                                            const pattern = flow.pattern ? String(flow.pattern) : null;
                                            const status = flow.status ? String(flow.status) : null;
                                            const count = flow.count ?? flow.total ?? flow.messages;
                                            return (
                                                <div
                                                    key={idx}
                                                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 flex items-center justify-between gap-3"
                                                >
                                                    <div className="min-w-0 space-y-1">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span className="font-mono text-xs font-bold text-slate-800">
                                                                {queue}
                                                            </span>
                                                            {pattern && (
                                                                <>
                                                                    <ArrowRight size={13} className="text-slate-400" />
                                                                    <span className="font-mono text-xs text-[#3525CD] font-semibold">
                                                                        {pattern}
                                                                    </span>
                                                                </>
                                                            )}
                                                        </div>
                                                        {count !== undefined && (
                                                            <p className="text-xs text-slate-500 tabular-nums">
                                                                Messages: <strong>{String(count)}</strong>
                                                            </p>
                                                        )}
                                                    </div>
                                                    {status && (
                                                        <Badge variant={statusBadgeVariant(status)} size="sm" dot>
                                                            {status}
                                                        </Badge>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                                <AnimatePresence initial={false}>
                                    {showFlowsRaw && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={transition}
                                            className="overflow-hidden"
                                        >
                                            <pre className="max-h-[420px] overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                                                {JSON.stringify(flowsQuery.data, null, 2)}
                                            </pre>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </CardBody>
                        </Card>
                    </motion.div>
                )}

                {tab === "messages" && (
                    <motion.div
                        key="msg-tab-messages"
                        variants={fadeInUp}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                    >
                        <DataTableCard>
                            <DataTableToolbar>
                                <div className="flex flex-wrap items-center gap-3">
                                    <div className="flex-1 min-w-[220px]">
                                        <Input
                                            placeholder="Search by messageId, queue, or pattern..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            leftIcon={Search}
                                            fullWidth
                                        />
                                    </div>
                                    <div className="w-auto">
                                        <Select
                                            options={statusOptions}
                                            value={statusFilter}
                                            onChange={(val) => setStatusFilter(val)}
                                            fullWidth
                                        />
                                    </div>
                                    <span className="text-xs font-medium text-slate-600 tabular-nums ml-auto">
                                        {filteredMessages.length} messages
                                    </span>
                                </div>
                            </DataTableToolbar>

                            <Table
                                columns={messageColumns}
                                data={filteredMessages}
                                keyExtractor={(row, idx) => row.messageId || idx}
                                loading={messagesQuery.isLoading}
                                emptyMessage="No message logs found."
                                striped
                            />
                            <DataTableFooter className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                                <span>Showing {filteredMessages.length} message logs</span>
                                <span>Live telemetry</span>
                            </DataTableFooter>
                        </DataTableCard>
                    </motion.div>
                )}
            </AnimatePresence>

            <Drawer
                isOpen={Boolean(selectedMessageId)}
                onClose={() => setSelectedMessageId(null)}
                title={`Message ${selectedMessageId}`}
                badge={
                    detailObj?.status ? (
                        <Badge variant={statusBadgeVariant(detailObj.status)} size="sm" dot>
                            {detailObj.status}
                        </Badge>
                    ) : undefined
                }
                footer={
                    <div className="flex justify-end gap-2">
                        <Button
                            variant="outline"
                            icon={Copy}
                            disabled={!detailQuery.data}
                            onClick={() => {
                                navigator.clipboard.writeText(JSON.stringify(detailQuery.data, null, 2));
                                toast.success("JSON copied to clipboard");
                            }}
                        >
                            Copy JSON
                        </Button>
                        <Button onClick={() => setSelectedMessageId(null)}>Close</Button>
                    </div>
                }
            >
                {detailQuery.isLoading ? (
                    <div className="flex justify-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                    </div>
                ) : detailObj ? (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {[
                                { label: "Message ID", value: detailObj.messageId || selectedMessageId },
                                { label: "Queue", value: detailObj.queue || "—" },
                                { label: "Pattern", value: detailObj.pattern || "—" },
                                {
                                    label: "Created At",
                                    value: detailObj.createdAt ? formatDateTime(detailObj.createdAt) : "—",
                                },
                            ].map((item) => (
                                <div key={item.label} className="min-w-0 rounded-xl border border-slate-300 bg-slate-50/70 p-3">
                                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                        {item.label}
                                    </span>
                                    <span className="mt-1 block min-w-0 font-mono text-xs font-semibold text-slate-800 break-all">
                                        {item.value}
                                    </span>
                                </div>
                            ))}
                            <div className="min-w-0 rounded-xl border border-slate-300 bg-slate-50/70 p-3 sm:col-span-2">
                                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    Status
                                </span>
                                <div className="mt-1">
                                    <Badge variant={statusBadgeVariant(detailObj.status)} size="sm" dot>
                                        {detailObj.status || "UNKNOWN"}
                                    </Badge>
                                </div>
                            </div>
                        </div>

                        <div>
                            <Button
                                size="sm"
                                variant="ghost"
                                icon={Code2}
                                onClick={() => setShowDetailRaw((v) => !v)}
                                className="text-xs text-slate-500"
                            >
                                Raw Payload
                                <ChevronDown
                                    size={14}
                                    className={cn("ml-1 transition-transform", showDetailRaw && "rotate-180")}
                                />
                            </Button>
                            <AnimatePresence initial={false}>
                                {showDetailRaw && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: "auto", opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={transition}
                                        className="overflow-hidden mt-2"
                                    >
                                        <pre className="max-h-72 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                                            {JSON.stringify(detailQuery.data, null, 2)}
                                        </pre>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                ) : null}
            </Drawer>
        </PageWrapper>
    );
}

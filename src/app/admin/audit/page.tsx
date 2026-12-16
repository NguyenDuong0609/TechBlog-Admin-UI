"use client";

import { projectQueryKey } from "@/lib/query-keys";
import { FormEvent, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Code2, Copy, Loader2, RotateCcw, Search } from "lucide-react";
import { motion } from "framer-motion";
import { transition } from "@/motion/transitions";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody, Input, Modal, Select } from "@/components/ui";
import { auditApi, type AuditEventRecord, type AuditFilters } from "@/lib/api/audit.api";
import { toast } from "@/lib/toast";
import { cn, formatDate } from "@/lib/utils";

const PAGE_SIZE = 50;

const emptyDraftFilters = {
    eventType: "",
    action: "",
    userId: "",
    resourceType: "",
    resourceId: "",
};

export default function AuditPage() {
    const [draftFilters, setDraftFilters] = useState(emptyDraftFilters);
    const [filters, setFilters] = useState<AuditFilters>({});
    const [mode, setMode] = useState<"events" | "user" | "resource">("events");
    const [offset, setOffset] = useState(0);
    const [inspectingEvent, setInspectingEvent] = useState<AuditEventRecord | null>(null);

    const eventsQuery = useQuery({
        queryKey: projectQueryKey(["audit-events", mode, filters, offset]),
        queryFn: async () => {
            if (mode === "user" && filters.userId) {
                return (await auditApi.getByUser(filters.userId, PAGE_SIZE, offset)).data;
            }
            if (mode === "resource" && filters.resourceType && filters.resourceId) {
                return (await auditApi.getByResource(filters.resourceType, filters.resourceId, PAGE_SIZE, offset)).data;
            }
            return (await auditApi.getEvents({
                ...filters,
                limit: PAGE_SIZE,
                offset,
            })).data;
        },
    });
    const page = eventsQuery.data || { items: [] as AuditEventRecord[], total: 0 };

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFilters({
            eventType: (draftFilters.eventType || undefined) as AuditFilters["eventType"],
            action: draftFilters.action.trim() || undefined,
            userId: draftFilters.userId.trim() || undefined,
            resourceType: draftFilters.resourceType.trim() || undefined,
            resourceId: draftFilters.resourceId.trim() || undefined,
        });
        setOffset(0);
    };

    const handleReset = () => {
        setDraftFilters(emptyDraftFilters);
        setFilters({});
        setOffset(0);
    };

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Audit Logs"
                description="Review security and business events recorded by the platform"
                icon={ClipboardList}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Audit Logs" },
                ]}
                actions={
                    <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
                        {(["events", "user", "resource"] as const).map((m) => (
                            <button
                                key={m}
                                type="button"
                                onClick={() => {
                                    setMode(m);
                                    setOffset(0);
                                }}
                                className={cn(
                                    "relative px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors",
                                    mode === m ? "text-white" : "text-slate-600 hover:text-slate-900",
                                )}
                            >
                                {mode === m && (
                                    <motion.span
                                        layoutId="audit-mode-tab"
                                        className="absolute inset-0 rounded-lg bg-[#3525CD]"
                                        transition={transition}
                                    />
                                )}
                                <span className="relative z-10">
                                    {m === "events" ? "All Events" : m === "user" ? "By User" : "By Resource"}
                                </span>
                            </button>
                        ))}
                    </div>
                }
            />

            <Card>
                <CardBody>
                    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {mode === "events" && (
                            <>
                                <Select
                                    label="Event type"
                                    options={[
                                        { value: "", label: "All event types" },
                                        { value: "security", label: "Security" },
                                        { value: "business", label: "Business" },
                                    ]}
                                    value={draftFilters.eventType}
                                    onChange={(val) =>
                                        setDraftFilters((current) => ({ ...current, eventType: val }))
                                    }
                                    fullWidth
                                />
                                <Input
                                    label="Action"
                                    placeholder="e.g. USER_CREATED"
                                    value={draftFilters.action}
                                    onChange={(event) =>
                                        setDraftFilters((current) => ({ ...current, action: event.target.value }))
                                    }
                                    fullWidth
                                />
                            </>
                        )}
                        {(mode === "events" || mode === "user") && (
                            <Input
                                label="User ID"
                                placeholder={mode === "user" ? "Enter User UUID (required)" : "Optional User UUID"}
                                value={draftFilters.userId}
                                onChange={(event) =>
                                    setDraftFilters((current) => ({ ...current, userId: event.target.value }))
                                }
                                fullWidth
                                required={mode === "user"}
                            />
                        )}
                        {(mode === "events" || mode === "resource") && (
                            <>
                                <Input
                                    label="Resource type"
                                    placeholder="e.g. User, Post"
                                    value={draftFilters.resourceType}
                                    onChange={(event) =>
                                        setDraftFilters((current) => ({
                                            ...current,
                                            resourceType: event.target.value,
                                        }))
                                    }
                                    fullWidth
                                    required={mode === "resource"}
                                />
                                <Input
                                    label="Resource ID"
                                    placeholder={mode === "resource" ? "Enter Resource UUID" : "Optional Resource ID"}
                                    value={draftFilters.resourceId}
                                    onChange={(event) =>
                                        setDraftFilters((current) => ({
                                            ...current,
                                            resourceId: event.target.value,
                                        }))
                                    }
                                    fullWidth
                                    required={mode === "resource"}
                                />
                            </>
                        )}
                        <div className="flex items-end gap-2">
                            <Button type="submit" icon={Search} isLoading={eventsQuery.isFetching}>
                                Apply filters
                            </Button>
                            <Button type="button" variant="ghost" icon={RotateCcw} onClick={handleReset}>
                                Reset
                            </Button>
                        </div>
                    </form>
                </CardBody>
            </Card>

            <Card>
                {eventsQuery.isLoading ? (
                    <CardBody className="flex h-48 items-center justify-center">
                        <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                    </CardBody>
                ) : eventsQuery.error ? (
                    <CardBody className="text-sm text-red-600">
                        Unable to load audit events: {eventsQuery.error instanceof Error
                            ? eventsQuery.error.message
                            : "Request failed"}
                    </CardBody>
                ) : page.items.length === 0 ? (
                    <CardBody className="py-12 text-center text-sm text-slate-500">
                        No audit events match the current filters.
                    </CardBody>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[760px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th className="px-5 py-3 font-semibold">Time</th>
                                    <th className="px-5 py-3 font-semibold">Event</th>
                                    <th className="px-5 py-3 font-semibold">Action</th>
                                    <th className="px-5 py-3 font-semibold">Resource</th>
                                    <th className="px-5 py-3 font-semibold">User</th>
                                    <th className="px-5 py-3 font-semibold">Details</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {page.items.map((item) => (
                                    <tr key={item.id} className="align-top hover:bg-slate-50/60 transition-colors">
                                        <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500 tabular-nums">
                                            {item.created_at ? formatDate(item.created_at) : "—"}
                                        </td>
                                        <td className="px-5 py-4">
                                            <Badge
                                                variant={item.event_type === "security" ? "warning" : "primary"}
                                                size="sm"
                                                dot
                                            >
                                                {item.event_type}
                                            </Badge>
                                        </td>
                                        <td className="px-5 py-4 font-semibold text-slate-800">{item.action}</td>
                                        <td className="px-5 py-4 text-slate-600">
                                            {item.resource_type || "—"}
                                            {item.resource_id && (
                                                <div className="mt-1 max-w-40 truncate font-mono text-[11px] text-slate-400">
                                                    {item.resource_id}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-5 py-4 max-w-40 truncate font-mono text-xs text-slate-500">
                                            {item.actor_user_id || item.subject_user_id || "—"}
                                        </td>
                                        <td className="px-5 py-4">
                                            {item.metadata ? (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    icon={Code2}
                                                    onClick={() => setInspectingEvent(item)}
                                                    className="h-7 px-2.5 text-xs"
                                                >
                                                    Inspect JSON
                                                </Button>
                                            ) : (
                                                <span className="text-slate-400">—</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <CardBody className="flex items-center justify-between border-t border-slate-100">
                    <span className="text-xs text-slate-500 tabular-nums">
                        {page.total ? `${offset + 1}–${Math.min(offset + PAGE_SIZE, page.total)} of ${page.total}` : "No results"}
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
                            disabled={offset + PAGE_SIZE >= page.total}
                            onClick={() => setOffset(offset + PAGE_SIZE)}
                        >
                            Next
                        </Button>
                    </div>
                </CardBody>
            </Card>

            <Modal
                isOpen={Boolean(inspectingEvent)}
                onClose={() => setInspectingEvent(null)}
                title={inspectingEvent ? `Event Metadata · ${inspectingEvent.action}` : "Event Metadata"}
                size="lg"
                footer={
                    <div className="flex justify-end gap-2">
                        <Button
                            variant="outline"
                            icon={Copy}
                            onClick={() => {
                                if (!inspectingEvent?.metadata) return;
                                navigator.clipboard.writeText(JSON.stringify(inspectingEvent.metadata, null, 2));
                                toast.success("JSON copied to clipboard");
                            }}
                        >
                            Copy JSON
                        </Button>
                        <Button onClick={() => setInspectingEvent(null)}>Close</Button>
                    </div>
                }
            >
                {inspectingEvent && (
                    <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <Badge variant={inspectingEvent.event_type === "security" ? "warning" : "primary"} size="sm">
                                {inspectingEvent.event_type}
                            </Badge>
                            <span className="font-mono">{inspectingEvent.id}</span>
                        </div>
                        <pre className="max-h-96 overflow-auto rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-slate-100">
                            {JSON.stringify(inspectingEvent.metadata, null, 2)}
                        </pre>
                    </div>
                )}
            </Modal>
        </PageWrapper>
    );
}

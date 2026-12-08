"use client";


import { projectQueryKey } from "@/lib/query-keys";
import { FormEvent, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Loader2, Search } from "lucide-react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button, Card, CardBody, Input } from "@/components/ui";
import { auditApi, type AuditEventRecord, type AuditFilters } from "@/lib/api/audit.api";
import { formatDate } from "@/lib/utils";

const PAGE_SIZE = 50;

export default function AuditPage() {
    const [draftFilters, setDraftFilters] = useState({
        eventType: "",
        action: "",
        userId: "",
        resourceType: "",
        resourceId: "",
    });
    const [filters, setFilters] = useState<AuditFilters>({});
    const [mode, setMode] = useState<"events" | "user" | "resource">("events");
    const [offset, setOffset] = useState(0);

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
                    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                        {(["events", "user", "resource"] as const).map((m) => (
                            <button
                                key={m}
                                type="button"
                                onClick={() => {
                                    setMode(m);
                                    setOffset(0);
                                }}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md transition ${
                                    mode === m ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"
                                }`}
                            >
                                {m === "events" ? "All Events" : m === "user" ? "By User" : "By Resource"}
                            </button>
                        ))}
                    </div>
                }
            />

            <Card>
                <CardBody>
                    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        <div className="flex flex-col gap-1.5">
                            <label htmlFor="audit-event-type" className="text-sm font-medium text-slate-700">
                                Event type
                            </label>
                            <select
                                id="audit-event-type"
                                value={draftFilters.eventType}
                                onChange={(event) => setDraftFilters((current) => ({
                                    ...current,
                                    eventType: event.target.value,
                                }))}
                                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700"
                            >
                                <option value="">All event types</option>
                                <option value="security">Security</option>
                                <option value="business">Business</option>
                            </select>
                        </div>
                        <Input
                            label="Action"
                            placeholder="e.g. USER_CREATED"
                            value={draftFilters.action}
                            onChange={(event) => setDraftFilters((current) => ({ ...current, action: event.target.value }))}
                            fullWidth
                        />
                        <Input
                            label="User ID"
                            value={draftFilters.userId}
                            onChange={(event) => setDraftFilters((current) => ({ ...current, userId: event.target.value }))}
                            fullWidth
                        />
                        <Input
                            label="Resource type"
                            placeholder="e.g. User"
                            value={draftFilters.resourceType}
                            onChange={(event) => setDraftFilters((current) => ({ ...current, resourceType: event.target.value }))}
                            fullWidth
                        />
                        <Input
                            label="Resource ID"
                            value={draftFilters.resourceId}
                            onChange={(event) => setDraftFilters((current) => ({ ...current, resourceId: event.target.value }))}
                            fullWidth
                        />
                        <div className="flex items-end">
                            <Button type="submit" icon={Search} isLoading={eventsQuery.isFetching}>
                                Apply filters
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
                                    <tr key={item.id} className="align-top">
                                        <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                                            {item.created_at ? formatDate(item.created_at) : "—"}
                                        </td>
                                        <td className="px-5 py-4">
                                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                                                {item.event_type}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4 font-medium text-slate-800">{item.action}</td>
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
                                                <details className="max-w-sm">
                                                    <summary className="cursor-pointer text-xs font-medium text-indigo-600">
                                                        View metadata
                                                    </summary>
                                                    <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-slate-50 p-3 text-[11px] text-slate-600">
                                                        {JSON.stringify(item.metadata, null, 2)}
                                                    </pre>
                                                </details>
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
                    <span className="text-xs text-slate-500">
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
        </PageWrapper>
    );
}

"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { projectQueryKey } from "@/lib/query-keys";
import { furnitureApi } from "../api";
import { toast } from "@/lib/toast";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import {
    Badge,
    Button,
    Card,
    CardBody,
    CardHeader,
    DataTableCard,
    DataTableToolbar,
    DataTableFooter,
    GlassStatCard,
    type GlassStatTone,
    Input,
    Pagination,
    Select,
    Table,
    type TableColumn,
} from "@/components/ui";
import { formatDateTime, formatReportValue } from "../format";
import { useFurnitureReport, useFurnitureReportCatalog } from "../hooks";
import type { ReportQueryParams } from "../api";
import type { FurnitureOrderStatus, FurnitureReportDefinition } from "../types";
import { BarChart3, ChevronRight, Download, FileSpreadsheet, History, Loader2, RefreshCw, Search } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { containerVariants, fadeInUp } from "@/motion/variants";
import { transition } from "@/motion/transitions";
import { cn, formatNumber } from "@/lib/utils";

const PAGE_SIZE = 50;

function toDateInput(date: Date) {
    return date.toISOString().slice(0, 10);
}

function defaultRange() {
    const to = new Date();
    const from = new Date();
    from.setDate(from.getDate() - 29);
    return { from: toDateInput(from), to: toDateInput(to) };
}

function buildColumns(definition: FurnitureReportDefinition | undefined): TableColumn<Record<string, unknown>>[] {
    return (definition?.columns ?? []).map((column) => ({
        key: column.key,
        header: column.header,
        width: column.width ? `${column.width * 8}px` : undefined,
        align: column.type === "int" || column.type === "money" || column.type === "percent" ? "right" : "left",
        render: (value) => formatReportValue(value, column.type),
    }));
}

function downloadCsv(definition: FurnitureReportDefinition | undefined, rows: Array<Record<string, unknown>>) {
    if (!definition) return;
    const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const header = definition.columns.map((column) => escape(column.header)).join(",");
    const body = rows.map((row) => definition.columns.map((column) => escape(row[column.key])).join(",")).join("\n");
    const blob = new Blob([`${header}\n${body}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${definition.id}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
}

export default function FurnitureReportsPage() {
    const queryClient = useQueryClient();
    const [viewMode, setViewMode] = useState<"reports" | "exports">("reports");
    const [exportingFormat, setExportingFormat] = useState<"csv" | "xlsx" | null>(null);

    const exportsHistoryQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "report-exports"]),
        queryFn: async () => (await furnitureApi.reports.exportsHistory()).data || [],
        enabled: viewMode === "exports",
        refetchInterval: viewMode === "exports" ? 5000 : false,
    });

    const handleAsyncExport = async (format: "csv" | "xlsx") => {
        if (!activeReportId) return;
        setExportingFormat(format);
        try {
            const response = await fetch(`/api/proxy/admin/reports/${encodeURIComponent(activeReportId)}/export`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    format,
                    from,
                    to,
                    basis,
                    groupBy,
                }),
            });
            if (!response.ok) {
                const errText = await response.text().catch(() => "");
                throw new Error(errText || `Export failed (${response.status})`);
            }
            if (response.status === 202) {
                const json = (await response.json()) as { exportId?: string; data?: { exportId?: string } };
                const exportId = json.exportId ?? json.data?.exportId;
                toast.success(exportId ? `Export queued (${exportId}). Check Export History.` : "Export queued.");
                queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "report-exports"]) });
                setViewMode("exports");
                return;
            }
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${activeReportId}-${new Date().toISOString().slice(0, 10)}.${format}`;
            a.click();
            URL.revokeObjectURL(url);
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "report-exports"]) });
            toast.success(`Exported ${format.toUpperCase()} file`);
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to export report");
        } finally {
            setExportingFormat(null);
        }
    };

    const downloadExportMutation = useMutation({
        mutationFn: async (exportId: string) => {
            const res = await furnitureApi.reports.createDownloadLink(exportId);
            const url = res.data?.url;
            if (!url) throw new Error("Download URL unavailable");
            const proxyUrl = url.startsWith("/api/") ? url : `/api/proxy${url.startsWith("/") ? url : `/${url}`}`;
            window.open(proxyUrl, "_blank", "noopener,noreferrer");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to download export"),
    });
    const defaults = useMemo(() => defaultRange(), []);
    const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [cursor, setCursor] = useState<string | undefined>(undefined);
    const [cursorHistory, setCursorHistory] = useState<string[]>([]);
    const [from, setFrom] = useState(defaults.from);
    const [to, setTo] = useState(defaults.to);
    const [basis, setBasis] = useState<"PAID" | "ORDER">("PAID");
    const [groupBy, setGroupBy] = useState<"day" | "week" | "month" | "quarter" | "year">("month");
    const [status, setStatus] = useState<FurnitureOrderStatus | "all">("all");
    const [paymentMethod, setPaymentMethod] = useState("");
    const [categoryId, setCategoryId] = useState("all");
    const [brandId, setBrandId] = useState("all");
    const [city, setCity] = useState("");
    const [search, setSearch] = useState("");
    const [sortBy, setSortBy] = useState("");
    const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

    const { data: catalog, isLoading: catalogLoading, error: catalogError } = useFurnitureReportCatalog();
    const reports = useMemo(() => catalog?.reports ?? [], [catalog?.reports]);
    const groupedReports = useMemo(() => {
        const map = new Map<string, FurnitureReportDefinition[]>();
        for (const r of reports) {
            const groupName = r.group || "General";
            const list = map.get(groupName) ?? [];
            list.push(r);
            map.set(groupName, list);
        }
        return Array.from(map.entries());
    }, [reports]);
    const selectedReport = reports.find((report) => report.id === selectedReportId) ?? reports[0];
    const activeReportId = selectedReport?.id ?? null;
    const filters = useMemo(() => selectedReport?.filters ?? [], [selectedReport]);
    const lookups = catalog?.lookups;

    const params = useMemo<Partial<ReportQueryParams>>(() => {
        const next: Partial<ReportQueryParams> = {
            from,
            to,
            page,
            limit: PAGE_SIZE,
        };
        if (filters.includes("basis")) next.basis = basis;
        if (filters.includes("groupBy")) next.groupBy = groupBy;
        if (filters.includes("status") && status !== "all") next.status = status;
        if (filters.includes("paymentMethod") && paymentMethod) next.paymentMethod = paymentMethod;
        if (filters.includes("categoryId") && categoryId !== "all") next.categoryId = Number(categoryId);
        if (filters.includes("brandId") && brandId !== "all") next.brandId = Number(brandId);
        if (filters.includes("city") && city.trim()) next.city = city.trim();
        if (selectedReport?.searchable && search.trim()) next.q = search.trim();
        if (sortBy) {
            next.sortBy = sortBy;
            next.sortDir = sortDir;
        }
        if (cursor) next.cursor = cursor;
        return next;
    }, [from, to, page, filters, basis, groupBy, status, paymentMethod, categoryId, brandId, city, search, sortBy, sortDir, cursor, selectedReport?.searchable]);

    const { data: result, isLoading, isFetching, error } = useFurnitureReport(activeReportId, params);
    const columns = useMemo(() => buildColumns(selectedReport), [selectedReport]);
    const rows = useMemo(() => result?.rows ?? [], [result?.rows]);

    const summaryMetrics = useMemo(() => {
        const numericCols = (selectedReport?.columns ?? [])
            .filter((c) => c.type === "money" || c.type === "int")
            .slice(0, 2);

        const colSummaries = numericCols.map((col) => {
            const total = rows.reduce((sum, row) => {
                const raw = Number(row[col.key] ?? 0);
                return sum + (Number.isFinite(raw) ? raw : 0);
            }, 0);
            return {
                label: `${col.header} (Page)`,
                value: formatReportValue(total, col.type),
            };
        });

        return [
            { label: "Total Records", value: formatNumber(result?.total ?? rows.length) },
            ...colSummaries,
        ];
    }, [selectedReport?.columns, rows, result?.total]);

    const exportsList = exportsHistoryQuery.data || [];
    const hasActiveExports = exportsList.some(
        (exp) => exp.status !== "DONE" && exp.status !== "COMPLETED" && exp.status !== "FAILED",
    );

    const selectReport = (reportId: string) => {
        setSelectedReportId(reportId);
        setPage(1);
        setCursor(undefined);
        setCursorHistory([]);
        setSortBy("");
    };

    const resetFilters = () => {
        const range = defaultRange();
        setFrom(range.from);
        setTo(range.to);
        setBasis("PAID");
        setGroupBy("month");
        setStatus("all");
        setPaymentMethod("");
        setCategoryId("all");
        setBrandId("all");
        setCity("");
        setSearch("");
        setPage(1);
        setCursor(undefined);
        setCursorHistory([]);
    };

    const isDetail = Boolean(selectedReport?.detail);
    const totalPages = Math.max(1, Math.ceil((result?.total ?? 0) / PAGE_SIZE));

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Reports"
                description="Sales, product, and operations reports"
                icon={BarChart3}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/reports" },
                    { label: "Reports" },
                ]}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
                            {([
                                { key: "reports", label: "Reports", icon: BarChart3 },
                                { key: "exports", label: "Export History", icon: History },
                            ] as const).map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setViewMode(tab.key)}
                                    className={cn(
                                        "relative inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors",
                                        viewMode === tab.key ? "text-white" : "text-slate-600 hover:text-slate-900",
                                    )}
                                >
                                    {viewMode === tab.key && (
                                        <motion.span
                                            layoutId="reports-view-tab"
                                            className="absolute inset-0 rounded-lg bg-[#3525CD]"
                                            transition={transition}
                                        />
                                    )}
                                    <tab.icon size={13} className="relative z-10" />
                                    <span className="relative z-10">{tab.label}</span>
                                </button>
                            ))}
                        </div>
                        {viewMode === "reports" && (
                            <>
                                <Button icon={Download} variant="outline" size="sm" onClick={() => downloadCsv(selectedReport, rows)} disabled={!rows.length}>
                                    Page CSV
                                </Button>
                                <Button
                                    icon={FileSpreadsheet}
                                    size="sm"
                                    isLoading={exportingFormat === "csv"}
                                    disabled={!activeReportId}
                                    onClick={() => handleAsyncExport("csv")}
                                >
                                    Export CSV
                                </Button>
                                <Button
                                    icon={FileSpreadsheet}
                                    variant="secondary"
                                    size="sm"
                                    isLoading={exportingFormat === "xlsx"}
                                    disabled={!activeReportId}
                                    onClick={() => handleAsyncExport("xlsx")}
                                >
                                    Export XLSX
                                </Button>
                            </>
                        )}
                    </div>
                }
            />

            <AnimatePresence mode="wait">
                {viewMode === "exports" ? (
                    <motion.div
                        key="reports-exports-view"
                        variants={fadeInUp}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                    >
                        <Card>
                            <CardHeader
                                title="Background Export History"
                                subtitle="CSV / XLSX exports processed asynchronously via RabbitMQ"
                                action={
                                    <div className="flex items-center gap-2">
                                        {hasActiveExports && (
                                            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                                                <span className="relative flex h-2 w-2">
                                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
                                                </span>
                                                Auto-refreshing 5s
                                            </span>
                                        )}
                                        <Button size="sm" variant="ghost" icon={RefreshCw} onClick={() => exportsHistoryQuery.refetch()}>
                                            Refresh
                                        </Button>
                                    </div>
                                }
                            />
                            <CardBody>
                                {exportsHistoryQuery.isLoading ? (
                                    <div className="flex h-32 items-center justify-center">
                                        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                                    </div>
                                ) : exportsList.length === 0 ? (
                                    <p className="py-8 text-center text-sm text-slate-400">No background exports yet.</p>
                                ) : (
                                    <div className="divide-y divide-slate-100">
                                        {exportsList.map((exp) => {
                                            const createdAt = (exp as { createdAt?: string }).createdAt;
                                            return (
                                                <div key={exp.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                                                    <div className="space-y-1">
                                                        <div className="flex items-center gap-2">
                                                            <p className="font-semibold text-slate-800">{exp.reportId}</p>
                                                            <Badge variant={exp.format.toLowerCase() === "xlsx" ? "info" : "primary"} size="sm">
                                                                {exp.format.toUpperCase()}
                                                            </Badge>
                                                        </div>
                                                        <p className="text-xs font-mono text-slate-400">
                                                            {exp.id}
                                                            {createdAt ? ` · ${formatDateTime(createdAt)}` : ""}
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <Badge variant={exp.status === "DONE" || exp.status === "COMPLETED" ? "success" : exp.status === "FAILED" ? "danger" : "warning"} dot>
                                                            {exp.status}
                                                        </Badge>
                                                        {(exp.status === "DONE" || exp.status === "COMPLETED") && (
                                                            <Button
                                                                size="sm"
                                                                icon={Download}
                                                                isLoading={downloadExportMutation.isPending}
                                                                onClick={() => downloadExportMutation.mutate(exp.id)}
                                                            >
                                                                Download
                                                            </Button>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </CardBody>
                        </Card>
                    </motion.div>
                ) : (
                    <motion.div
                        key="reports-catalog-view"
                        variants={fadeInUp}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                        className="grid grid-cols-1 gap-6 xl:grid-cols-[280px_1fr]"
                    >
                        <Card className="h-fit">
                            <CardHeader title="Reports" subtitle={`${reports.length} available`} />
                            <CardBody className="space-y-4">
                                {catalogLoading && <p className="text-sm text-slate-400">Loading reports...</p>}
                                {catalogError && <p className="text-sm text-red-600">{catalogError instanceof Error ? catalogError.message : "Failed to load reports"}</p>}
                                {groupedReports.map(([groupName, groupItems]) => (
                                    <div key={groupName} className="space-y-1">
                                        <p className="px-3 text-[10px] font-extrabold uppercase tracking-widest text-slate-400 mb-1.5">
                                            {groupName}
                                        </p>
                                        {groupItems.map((report) => {
                                            const isActive = report.id === activeReportId;
                                            return (
                                                <button
                                                    key={report.id}
                                                    type="button"
                                                    onClick={() => selectReport(report.id)}
                                                    className={cn(
                                                        "relative w-full rounded-xl px-3 py-2.5 text-left transition-colors",
                                                        isActive ? "text-[#3525CD]" : "text-slate-700 hover:bg-slate-50",
                                                    )}
                                                >
                                                    {isActive && (
                                                        <motion.span
                                                            layoutId="active-report-item"
                                                            className="absolute inset-0 rounded-xl bg-[#3525CD]/10 border border-[#3525CD]/20"
                                                            transition={transition}
                                                        />
                                                    )}
                                                    <span className="relative z-10 block text-sm font-semibold">{report.title}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                ))}
                            </CardBody>
                        </Card>

                <div className="space-y-6">
                    {selectedReport && (
                        <DataTableCard>
                            <DataTableToolbar className="flex-col items-start gap-3">
                                <div className="w-full">
                                    <h3 className="text-sm font-semibold text-slate-800">{selectedReport.title}</h3>
                                    {selectedReport.description && (
                                        <p className="text-xs text-slate-500 mt-0.5">{selectedReport.description}</p>
                                    )}
                                </div>
                                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                                    <Input label="From" type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1); }} fullWidth />
                                    <Input label="To" type="date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1); }} fullWidth />
                                    {filters.includes("basis") && (
                                        <Select label="Basis" value={basis} onChange={(value) => setBasis(value as typeof basis)} options={[{ value: "PAID", label: "Paid date" }, { value: "ORDER", label: "Order date" }]} fullWidth />
                                    )}
                                    {filters.includes("groupBy") && (
                                        <Select label="Group by" value={groupBy} onChange={(value) => setGroupBy(value as typeof groupBy)} options={[
                                            { value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }, { value: "quarter", label: "Quarter" }, { value: "year", label: "Year" },
                                        ]} fullWidth />
                                    )}
                                    {filters.includes("status") && (
                                        <Select label="Order status" value={status} onChange={(value) => { setStatus(value as FurnitureOrderStatus | "all"); setPage(1); }} options={[
                                            { value: "all", label: "All statuses" },
                                            ...(lookups?.statuses ?? []).map((value) => ({ value, label: value })),
                                        ]} fullWidth />
                                    )}
                                    {filters.includes("paymentMethod") && (
                                        <Select label="Payment method" value={paymentMethod || "all"} onChange={(value) => { setPaymentMethod(value === "all" ? "" : value); setPage(1); }} options={[
                                            { value: "all", label: "All methods" },
                                            ...(lookups?.paymentMethods ?? []).map((value) => ({ value, label: value })),
                                        ]} fullWidth />
                                    )}
                                    {filters.includes("categoryId") && (
                                        <Select label="Category" value={categoryId} onChange={(value) => { setCategoryId(value); setPage(1); }} options={[
                                            { value: "all", label: "All categories" },
                                            ...(lookups?.categories ?? []).map((item) => ({ value: String(item.id), label: item.name ?? String(item.id) })),
                                        ]} fullWidth />
                                    )}
                                    {filters.includes("brandId") && (
                                        <Select label="Brand" value={brandId} onChange={(value) => { setBrandId(value); setPage(1); }} options={[
                                            { value: "all", label: "All brands" },
                                            ...(lookups?.brands ?? []).map((item) => ({ value: String(item.id), label: item.name ?? String(item.id) })),
                                        ]} fullWidth />
                                    )}
                                    {filters.includes("city") && (
                                        <Input label="City" value={city} onChange={(event) => { setCity(event.target.value); setPage(1); }} fullWidth />
                                    )}
                                    {selectedReport.searchable && (
                                        <Input label="Search" placeholder="Search..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} leftIcon={Search} fullWidth />
                                    )}
                                </div>

                                {selectedReport.sortable?.length ? (
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Select
                                            value={sortBy || selectedReport.defaultSort || ""}
                                            onChange={(value) => { setSortBy(value); setPage(1); }}
                                            options={[
                                                ...(selectedReport.defaultSort ? [{ value: selectedReport.defaultSort, label: `Sort: ${selectedReport.columns.find((column) => column.key === selectedReport.defaultSort)?.header ?? selectedReport.defaultSort}` }] : []),
                                                ...selectedReport.sortable
                                                    .filter((key) => key !== selectedReport.defaultSort)
                                                    .map((key) => ({ value: key, label: selectedReport.columns.find((column) => column.key === key)?.header ?? key })),
                                            ]}
                                            className="w-56"
                                        />
                                        <Button variant="outline" size="sm" onClick={() => { setSortDir((current) => (current === "asc" ? "desc" : "asc")); setPage(1); }}>
                                            {sortDir === "asc" ? "Ascending" : "Descending"}
                                        </Button>
                                        <Button variant="ghost" size="sm" onClick={resetFilters}>Reset filters</Button>
                                    </div>
                                ) : (
                                    <div className="flex justify-end">
                                        <Button variant="ghost" size="sm" onClick={resetFilters}>Reset filters</Button>
                                    </div>
                                )}
                            </DataTableToolbar>

                            {error ? (
                                    <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
                                        Failed to load report: {error instanceof Error ? error.message : "Unknown error"}
                                    </div>
                                ) : (
                                    <>
                                        {rows.length > 0 && (
                                            <motion.div
                                                variants={containerVariants}
                                                initial="initial"
                                                animate="animate"
                                                className="grid grid-cols-1 sm:grid-cols-3 gap-3"
                                            >
                                                {summaryMetrics.map((metric, idx) => {
                                                    const tones: GlassStatTone[] = ["indigo", "emerald", "amber"];
                                                    return (
                                                        <motion.div key={metric.label} variants={fadeInUp}>
                                                            <GlassStatCard
                                                                label={metric.label}
                                                                value={metric.value}
                                                                tone={tones[idx % tones.length]}
                                                                footer="Report summary"
                                                            />
                                                        </motion.div>
                                                    );
                                                })}
                                            </motion.div>
                                        )}
                                        <Table
                                            columns={columns}
                                            data={rows}
                                            keyExtractor={(_, index) => index}
                                            loading={isLoading}
                                            emptyMessage="No report rows"
                                            striped
                                        />
                                        {isDetail ? (
                                            <div className="flex items-center justify-between px-4 py-3">
                                                <p className="text-sm text-slate-500">{rows.length} rows loaded{result?.nextCursor ? " — more available" : ""}</p>
                                                <div className="flex gap-2">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        disabled={!cursorHistory.length}
                                                        onClick={() => {
                                                            const previous = cursorHistory[cursorHistory.length - 1];
                                                            setCursorHistory((current) => current.slice(0, -1));
                                                            setCursor(previous);
                                                        }}
                                                    >
                                                        Previous
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        disabled={!result?.nextCursor}
                                                        onClick={() => {
                                                            if (result?.nextCursor) {
                                                                setCursorHistory((current) => [...current, cursor ?? ""]);
                                                                setCursor(result.nextCursor);
                                                            }
                                                        }}
                                                    >
                                                        Next <ChevronRight size={14} />
                                                    </Button>
                                                </div>
                                            </div>
                                        ) : null}
                                        {isFetching && !isLoading && <p className="text-xs text-slate-400">Refreshing...</p>}
                                        {catalog?.canPii === false && (
                                            <p className="text-xs text-slate-400">
                                                <Badge variant="info">PII hidden</Badge> Some personal columns require the report:pii permission.
                                            </p>
                                        )}
                                    </>
                                )}
                            <DataTableFooter>
                                <span className="text-sm text-gray-500">
                                    {rows.length > 0 ? `Showing ${rows.length} of ${result?.total ?? rows.length} results` : "No results"}
                                </span>
                                {!isDetail && totalPages > 1 && (
                                    <Pagination
                                        currentPage={page}
                                        totalPages={totalPages}
                                        onPageChange={setPage}
                                        totalItems={result?.total}
                                        itemsPerPage={PAGE_SIZE}
                                    />
                                )}
                            </DataTableFooter>
                        </DataTableCard>
                    )}
                </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </PageWrapper>
    );
}

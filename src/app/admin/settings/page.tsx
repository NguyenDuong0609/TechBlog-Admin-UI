"use client";

import Link from "next/link";
import { projectQueryKey } from "@/lib/query-keys";
import { useState, useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardBody, Button, Input, Badge, Modal, Toggle } from "@/components/ui";
import { Settings, Save, Plus, Loader2, CheckCircle2, AlertCircle, Search, ArrowLeft, RefreshCw } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { fadeInUp } from "@/motion/variants";
import { cn } from "@/lib/utils";
import { settingsApi } from "@/lib/api/settings.api";
import { useAuthStore } from "@/store/auth.store";
import { toast } from "@/lib/toast";
import type { SettingItem } from "@/types/api";

const EMPTY_SETTINGS: SettingItem[] = [];

export default function SettingsPage() {
    const queryClient = useQueryClient();
    const projectId = useAuthStore((s) => s.projectId);
    const homeHref = projectId === "furniture" ? "/admin/products" : "/admin/dashboard";
    const { data, isLoading, error, refetch } = useQuery<SettingItem[]>({
        queryKey: projectQueryKey(["settings"]),
        queryFn: async () => (await settingsApi.getAll()).data || [],
    });
    const settings = data ?? EMPTY_SETTINGS;

    const [editingMap, setEditingMap] = useState<Record<string, string>>({});
    const [savingKey, setSavingKey] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [visibilityFilter, setVisibilityFilter] = useState<"all" | "public" | "private">("all");

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [newSetting, setNewSetting] = useState({
        key: "",
        value: "",
        description: "",
        isPublic: true,
    });

    useEffect(() => {
        if (!data) return;
        const next: Record<string, string> = {};
        data.forEach((s) => {
            if (typeof s.value === "string") {
                next[s.key] = s.value;
            } else if (typeof s.value === "object" && s.value !== null) {
                next[s.key] = JSON.stringify(s.value, null, 2);
            } else {
                next[s.key] = String(s.value ?? "");
            }
        });
        setEditingMap((prev) => {
            const prevKeys = Object.keys(prev);
            const nextKeys = Object.keys(next);
            if (
                prevKeys.length === nextKeys.length &&
                nextKeys.every((k) => prev[k] === next[k])
            ) {
                return prev;
            }
            return next;
        });
    }, [data]);

    const parseValue = (raw: string): unknown => {
        try {
            return JSON.parse(raw);
        } catch {
            return raw;
        }
    };

    const filteredSettings = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return settings.filter((item) => {
            if (visibilityFilter === "public" && !item.isPublic) return false;
            if (visibilityFilter === "private" && item.isPublic) return false;
            if (!q) return true;
            return (
                item.key.toLowerCase().includes(q) ||
                (item.description ?? "").toLowerCase().includes(q)
            );
        });
    }, [settings, searchQuery, visibilityFilter]);

    const handleSaveSetting = async (item: SettingItem, overrideValue?: unknown) => {
        setSavingKey(item.key);
        setFeedback(null);
        try {
            const val =
                overrideValue !== undefined
                    ? overrideValue
                    : parseValue(editingMap[item.key] ?? "");
            await settingsApi.upsert(item.key, {
                value: val,
                description: item.description,
                isPublic: item.isPublic,
            });
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["settings"]) });
            setFeedback({ type: "success", text: `Saved setting "${item.key}"` });
            toast.success(`Saved setting "${item.key}"`);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Failed to save setting";
            setFeedback({ type: "error", text: msg });
            toast.error(msg);
        } finally {
            setSavingKey(null);
        }
    };

    const handleCreateSetting = async () => {
        if (!newSetting.key.trim()) return;
        setSavingKey(newSetting.key);
        setFeedback(null);
        try {
            await settingsApi.upsert(newSetting.key.trim(), {
                value: parseValue(newSetting.value),
                description: newSetting.description.trim() || undefined,
                isPublic: newSetting.isPublic,
            });
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["settings"]) });
            setIsCreateOpen(false);
            setNewSetting({ key: "", value: "", description: "", isPublic: true });
            setFeedback({ type: "success", text: "Setting created/updated." });
            toast.success("Setting saved");
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Failed to create setting";
            setFeedback({ type: "error", text: msg });
            toast.error(msg);
        } finally {
            setSavingKey(null);
        }
    };

    if (isLoading) {
        return (
            <div className="flex bg-white h-96 items-center justify-center rounded-xl shadow-sm border border-slate-100">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            </div>
        );
    }

    if (error) {
        const errorMessage = (error as Error).message || "Failed to load settings";
        const isUnsupportedEndpoint =
            errorMessage.includes("Cannot GET") || errorMessage.includes("404");
        return (
            <PageWrapper className="space-y-6">
                <PageHeader
                    title="Settings"
                    description="Manage application settings stored in the backend"
                    icon={Settings}
                    breadcrumbs={[
                        { label: "Admin", href: homeHref },
                        { label: "Settings" },
                    ]}
                />
                <Card>
                    <CardBody className="flex flex-col items-center justify-center py-14 text-center space-y-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 border border-amber-200/70">
                            <AlertCircle className="h-6 w-6" />
                        </div>
                        <div className="space-y-1 max-w-md">
                            <h3 className="text-base font-bold text-slate-900">
                                {isUnsupportedEndpoint
                                    ? "Settings module is not available for this site"
                                    : "Unable to load settings"}
                            </h3>
                            <p className="text-sm text-slate-500">
                                {isUnsupportedEndpoint
                                    ? "The current backend does not expose the /settings endpoint."
                                    : errorMessage}
                            </p>
                        </div>
                        <div className="flex items-center gap-2.5 pt-1">
                            <Link href={homeHref}>
                                <Button variant="outline" icon={ArrowLeft}>
                                    Back to {projectId === "furniture" ? "Products" : "Dashboard"}
                                </Button>
                            </Link>
                            {!isUnsupportedEndpoint && (
                                <Button icon={RefreshCw} onClick={() => refetch()}>
                                    Retry
                                </Button>
                            )}
                        </div>
                    </CardBody>
                </Card>
            </PageWrapper>
        );
    }

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Settings"
                description="Manage application settings stored in the backend"
                icon={Settings}
                breadcrumbs={[
                    { label: "Admin", href: homeHref },
                    { label: "Settings" },
                ]}
                actions={
                    <Button icon={Plus} onClick={() => setIsCreateOpen(true)}>
                        Add Setting
                    </Button>
                }
            />

            <Card>
                <CardBody className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="sm:max-w-md w-full">
                        <Input
                            placeholder="Search by key or description..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            leftIcon={Search}
                            fullWidth
                        />
                    </div>
                    <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 self-start sm:self-auto">
                        {([
                            { key: "all", label: "Tất cả" },
                            { key: "public", label: "Public" },
                            { key: "private", label: "Private" },
                        ] as const).map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setVisibilityFilter(tab.key)}
                                className={cn(
                                    "px-3 py-1.5 text-xs font-semibold rounded-lg transition-all",
                                    visibilityFilter === tab.key
                                        ? "bg-white text-indigo-600 shadow-2xs"
                                        : "text-slate-600 hover:text-slate-900",
                                )}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </CardBody>
            </Card>

            <AnimatePresence>
                {feedback && (
                    <motion.div
                        variants={fadeInUp}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                        className={`flex items-center gap-2 p-3 rounded-xl text-xs font-medium border ${
                            feedback.type === "success"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-red-50 text-red-700 border-red-200"
                        }`}
                    >
                        {feedback.type === "success" ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                        <span>{feedback.text}</span>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="grid grid-cols-1 gap-4">
                {filteredSettings.map((item) => {
                    const rawVal = editingMap[item.key] ?? "";
                    const isBool = typeof item.value === "boolean" || rawVal === "true" || rawVal === "false";
                    const isJsonObject =
                        (typeof item.value === "object" && item.value !== null) ||
                        (rawVal.trim().startsWith("{") || rawVal.trim().startsWith("["));

                    return (
                        <Card key={item.key}>
                            <CardBody className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                                <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex items-center gap-2">
                                        <span className="font-mono text-sm font-bold text-slate-800">
                                            {item.key}
                                        </span>
                                        <Badge variant={item.isPublic ? "success" : "default"} size="sm">
                                            {item.isPublic ? "Public" : "Private"}
                                        </Badge>
                                    </div>
                                    {item.description && (
                                        <p className="text-xs text-slate-500">{item.description}</p>
                                    )}
                                </div>
                                <div className="flex items-start gap-3 md:w-1/2">
                                    {isBool ? (
                                        <div className="flex-1 flex items-center justify-end md:justify-start py-1">
                                            <Toggle
                                                label={rawVal === "true" ? "Enabled" : "Disabled"}
                                                checked={rawVal === "true"}
                                                onChange={(checked) => {
                                                    const nextStr = String(checked);
                                                    setEditingMap((prev) => ({
                                                        ...prev,
                                                        [item.key]: nextStr,
                                                    }));
                                                }}
                                            />
                                        </div>
                                    ) : isJsonObject ? (
                                        <textarea
                                            rows={3}
                                            value={rawVal}
                                            onChange={(e) =>
                                                setEditingMap((prev) => ({
                                                    ...prev,
                                                    [item.key]: e.target.value,
                                                }))
                                            }
                                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                        />
                                    ) : (
                                        <Input
                                            value={rawVal}
                                            onChange={(e) =>
                                                setEditingMap((prev) => ({
                                                    ...prev,
                                                    [item.key]: e.target.value,
                                                }))
                                            }
                                            fullWidth
                                        />
                                    )}
                                    <Button
                                        icon={Save}
                                        isLoading={savingKey === item.key}
                                        onClick={() => handleSaveSetting(item)}
                                    >
                                        Save
                                    </Button>
                                </div>
                            </CardBody>
                        </Card>
                    );
                })}
                {filteredSettings.length === 0 && (
                    <Card>
                        <CardBody className="text-center py-12 text-slate-400">
                            {settings.length === 0
                                ? 'No settings found. Click "Add Setting" to create one.'
                                : "No settings match your current search or filter."}
                        </CardBody>
                    </Card>
                )}
            </div>

            <Modal
                isOpen={isCreateOpen}
                onClose={() => setIsCreateOpen(false)}
                title="Add / Update Setting"
                footer={
                    <div className="flex justify-end gap-3">
                        <Button variant="ghost" onClick={() => setIsCreateOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleCreateSetting}
                            isLoading={savingKey === newSetting.key}
                            disabled={!newSetting.key.trim()}
                        >
                            Save Setting
                        </Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <Input
                        label="Key"
                        placeholder="e.g., site_name"
                        value={newSetting.key}
                        onChange={(e) => setNewSetting({ ...newSetting, key: e.target.value })}
                        fullWidth
                        required
                    />
                    <Input
                        label="Value (string or JSON)"
                        placeholder="My Tech Blog"
                        value={newSetting.value}
                        onChange={(e) => setNewSetting({ ...newSetting, value: e.target.value })}
                        fullWidth
                        required
                    />
                    <Input
                        label="Description"
                        placeholder="Optional description"
                        value={newSetting.description}
                        onChange={(e) => setNewSetting({ ...newSetting, description: e.target.value })}
                        fullWidth
                    />
                    <Toggle
                        label="Publicly accessible"
                        description="Allow guests to read this setting"
                        checked={newSetting.isPublic}
                        onChange={(checked) => setNewSetting({ ...newSetting, isPublic: checked })}
                    />
                </div>
            </Modal>
        </PageWrapper>
    );
}

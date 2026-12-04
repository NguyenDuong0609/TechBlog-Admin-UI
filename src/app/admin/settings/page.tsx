"use client";


import { projectQueryKey } from "@/lib/query-keys";
import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/common";
import { Card, CardBody, Button, Input, Badge, Modal, Toggle } from "@/components/ui";
import { Settings, Save, Plus, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { settingsApi } from "@/lib/api/settings.api";
import { toast } from "@/lib/toast";
import type { SettingItem } from "@/types/api";

export default function SettingsPage() {
    const queryClient = useQueryClient();
    const { data: settings = [], isLoading, error } = useQuery<SettingItem[]>({
        queryKey: projectQueryKey(["settings"]),
        queryFn: async () => (await settingsApi.getAll()).data || [],
    });

    const [editingMap, setEditingMap] = useState<Record<string, string>>({});
    const [savingKey, setSavingKey] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [newSetting, setNewSetting] = useState({
        key: "",
        value: "",
        description: "",
        isPublic: true,
    });

    useEffect(() => {
        const next: Record<string, string> = {};
        settings.forEach((s) => {
            next[s.key] = typeof s.value === "string" ? s.value : JSON.stringify(s.value);
        });
        setEditingMap(next);
    }, [settings]);

    const parseValue = (raw: string): unknown => {
        try {
            return JSON.parse(raw);
        } catch {
            return raw;
        }
    };

    const handleSaveSetting = async (item: SettingItem) => {
        setSavingKey(item.key);
        setFeedback(null);
        try {
            await settingsApi.upsert(item.key, {
                value: parseValue(editingMap[item.key] ?? ""),
                description: item.description,
                isPublic: item.isPublic,
            });
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["settings"]) });
            setFeedback({ type: "success", text: `Saved setting "${item.key}"` });
            toast.success(`Saved setting "${item.key}"`);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Failed to save setting";
            setFeedback({
                type: "error",
                text: msg,
            });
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
            setFeedback({
                type: "error",
                text: msg,
            });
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
        return (
            <div className="p-6 bg-red-50 text-red-600 rounded-xl border border-red-100">
                Error loading settings: {(error as Error).message}
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <PageHeader
                title="Settings"
                description="Manage application settings stored in the backend"
                icon={Settings}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Settings" },
                ]}
                actions={
                    <Button icon={Plus} onClick={() => setIsCreateOpen(true)}>
                        Add Setting
                    </Button>
                }
            />

            {feedback && (
                <div
                    className={`flex items-center gap-2 p-3 rounded-xl text-xs font-medium border ${
                        feedback.type === "success"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-red-50 text-red-700 border-red-200"
                    }`}
                >
                    {feedback.type === "success" ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                    <span>{feedback.text}</span>
                </div>
            )}

            <div className="grid grid-cols-1 gap-4">
                {settings.map((item) => (
                    <Card key={item.key}>
                        <CardBody className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center gap-2">
                                    <span className="font-mono text-sm font-bold text-slate-800">
                                        {item.key}
                                    </span>
                                    <Badge variant={item.isPublic ? "success" : "default"} size="sm">
                                        {item.isPublic ? "Public" : "Admin Only"}
                                    </Badge>
                                </div>
                                {item.description && (
                                    <p className="text-xs text-slate-500">{item.description}</p>
                                )}
                            </div>
                            <div className="flex items-center gap-3 md:w-1/2">
                                <Input
                                    value={editingMap[item.key] ?? ""}
                                    onChange={(e) =>
                                        setEditingMap((prev) => ({
                                            ...prev,
                                            [item.key]: e.target.value,
                                        }))
                                    }
                                    fullWidth
                                />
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
                ))}
                {settings.length === 0 && (
                    <Card>
                        <CardBody className="text-center py-12 text-slate-400">
                            No settings found. Click "Add Setting" to create one.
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
        </div>
    );
}

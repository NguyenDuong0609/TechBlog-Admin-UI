"use client";


import { projectQueryKey } from "@/lib/query-keys";
import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardBody, Button, Input, Toggle } from "@/components/ui";
import { SlidersHorizontal, Save, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { settingsApi } from "@/lib/api/settings.api";
import { toast } from "@/lib/toast";

export default function SystemSettingsPage() {
    const queryClient = useQueryClient();
    const { data: settings = [], isLoading } = useQuery({
        queryKey: projectQueryKey(["settings"]),
        queryFn: async () => (await settingsApi.getAll()).data || [],
    });

    const [siteTitle, setSiteTitle] = useState("TechBlog");
    const [maintenanceMode, setMaintenanceMode] = useState(false);
    const [allowRegistration, setAllowRegistration] = useState(true);
    const [commentsEnabled, setCommentsEnabled] = useState(true);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

    useEffect(() => {
        const findVal = (key: string) => settings.find((s) => s.key === key)?.value;
        if (findVal("site_title") !== undefined) setSiteTitle(String(findVal("site_title")));
        if (findVal("maintenance_mode") !== undefined) setMaintenanceMode(Boolean(findVal("maintenance_mode")));
        if (findVal("allow_registration") !== undefined) setAllowRegistration(Boolean(findVal("allow_registration")));
        if (findVal("comments_enabled") !== undefined) setCommentsEnabled(Boolean(findVal("comments_enabled")));
    }, [settings]);

    const handleSaveAll = async () => {
        setSaving(true);
        setFeedback(null);
        try {
            await Promise.all([
                settingsApi.upsert("site_title", { value: siteTitle, isPublic: true, description: "Public site title" }),
                settingsApi.upsert("maintenance_mode", { value: maintenanceMode, isPublic: true, description: "Maintenance mode toggle" }),
                settingsApi.upsert("allow_registration", { value: allowRegistration, isPublic: false, description: "Allow new user sign-ups" }),
                settingsApi.upsert("comments_enabled", { value: commentsEnabled, isPublic: true, description: "Enable post comments" }),
            ]);
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["settings"]) });
            setFeedback({ type: "success", text: "System settings saved to backend." });
            toast.success("System settings saved");
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Failed to save system settings";
            setFeedback({
                type: "error",
                text: msg,
            });
            toast.error(msg);
        } finally {
            setSaving(false);
        }
    };

    if (isLoading) {
        return (
            <div className="flex bg-white h-96 items-center justify-center rounded-xl shadow-sm border border-slate-100">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            </div>
        );
    }

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="System Settings"
                description="Configure global platform behavior"
                icon={SlidersHorizontal}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "System Settings" },
                ]}
                actions={
                    <Button icon={Save} isLoading={saving} onClick={handleSaveAll}>
                        Save Changes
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

            <Card>
                <CardBody className="space-y-6">
                    <Input
                        label="Site Title"
                        value={siteTitle}
                        onChange={(e) => setSiteTitle(e.target.value)}
                        fullWidth
                    />
                    <Toggle
                        label="Maintenance Mode"
                        description="Temporarily disable public access"
                        checked={maintenanceMode}
                        onChange={setMaintenanceMode}
                    />
                    <Toggle
                        label="Allow User Registration"
                        description="Allow new users to sign up"
                        checked={allowRegistration}
                        onChange={setAllowRegistration}
                    />
                    <Toggle
                        label="Enable Comments"
                        description="Allow comments on published posts"
                        checked={commentsEnabled}
                        onChange={setCommentsEnabled}
                    />
                </CardBody>
            </Card>
        </PageWrapper>
    );
}

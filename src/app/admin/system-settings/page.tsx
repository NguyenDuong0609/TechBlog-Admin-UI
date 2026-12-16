"use client";

import { projectQueryKey } from "@/lib/query-keys";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardBody, Button, Input, Toggle, Badge } from "@/components/ui";
import { SlidersHorizontal, Save, Loader2, CheckCircle2, AlertCircle, AlertTriangle, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { fadeInUp } from "@/motion/variants";
import { settingsApi } from "@/lib/api/settings.api";
import { toast } from "@/lib/toast";

interface SystemSettingsValues {
    siteTitle: string;
    maintenanceMode: boolean;
    allowRegistration: boolean;
    commentsEnabled: boolean;
}

export default function SystemSettingsPage() {
    const queryClient = useQueryClient();
    const { data: settings = [], isLoading } = useQuery({
        queryKey: projectQueryKey(["settings"]),
        queryFn: async () => (await settingsApi.getAll()).data || [],
    });

    const initialValues = useMemo<SystemSettingsValues>(() => {
        const findVal = (key: string) => settings.find((s) => s.key === key)?.value;
        return {
            siteTitle: findVal("site_title") !== undefined ? String(findVal("site_title")) : "TechBlog",
            maintenanceMode: findVal("maintenance_mode") !== undefined ? Boolean(findVal("maintenance_mode")) : false,
            allowRegistration: findVal("allow_registration") !== undefined ? Boolean(findVal("allow_registration")) : true,
            commentsEnabled: findVal("comments_enabled") !== undefined ? Boolean(findVal("comments_enabled")) : true,
        };
    }, [settings]);

    const [overrides, setOverrides] = useState<Partial<SystemSettingsValues>>({});
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

    const currentValues: SystemSettingsValues = {
        ...initialValues,
        ...overrides,
    };

    const isDirty =
        currentValues.siteTitle !== initialValues.siteTitle ||
        currentValues.maintenanceMode !== initialValues.maintenanceMode ||
        currentValues.allowRegistration !== initialValues.allowRegistration ||
        currentValues.commentsEnabled !== initialValues.commentsEnabled;

    const handleSaveAll = async () => {
        setSaving(true);
        setFeedback(null);
        try {
            await Promise.all([
                settingsApi.upsert("site_title", { value: currentValues.siteTitle, isPublic: true, description: "Public site title" }),
                settingsApi.upsert("maintenance_mode", { value: currentValues.maintenanceMode, isPublic: true, description: "Maintenance mode toggle" }),
                settingsApi.upsert("allow_registration", { value: currentValues.allowRegistration, isPublic: false, description: "Allow new user sign-ups" }),
                settingsApi.upsert("comments_enabled", { value: currentValues.commentsEnabled, isPublic: true, description: "Enable post comments" }),
            ]);
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["settings"]) });
            setOverrides({});
            setFeedback({ type: "success", text: "System settings saved to backend." });
            toast.success("System settings saved");
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Failed to save system settings";
            setFeedback({ type: "error", text: msg });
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
                    <div className="flex flex-wrap items-center gap-2">
                        {isDirty && (
                            <>
                                <Badge variant="warning" size="sm" dot>
                                    Unsaved changes
                                </Badge>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    icon={RotateCcw}
                                    onClick={() => setOverrides({})}
                                >
                                    Reset
                                </Button>
                            </>
                        )}
                        <Button icon={Save} isLoading={saving} disabled={!isDirty} onClick={handleSaveAll}>
                            Save Changes
                        </Button>
                    </div>
                }
            />

            <AnimatePresence>
                {currentValues.maintenanceMode && (
                    <motion.div
                        key="maintenance-banner"
                        variants={fadeInUp}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                        className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800"
                    >
                        <AlertTriangle size={16} className="shrink-0 text-amber-600" />
                        <span>
                            <strong>Maintenance Mode is active:</strong> Public visitors will see a maintenance notice until this toggle is turned off.
                        </span>
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {feedback && (
                    <motion.div
                        key="settings-feedback"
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

            <Card>
                <CardBody className="space-y-6">
                    <div className="space-y-4">
                        <div>
                            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                General Settings
                            </h2>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Core branding and site availability controls
                            </p>
                        </div>
                        <Input
                            label="Site Title"
                            value={currentValues.siteTitle}
                            onChange={(e) => setOverrides((prev) => ({ ...prev, siteTitle: e.target.value }))}
                            fullWidth
                        />
                        <Toggle
                            label="Maintenance Mode"
                            description="Temporarily disable public access"
                            checked={currentValues.maintenanceMode}
                            onChange={(checked) => setOverrides((prev) => ({ ...prev, maintenanceMode: checked }))}
                        />
                    </div>

                    <div className="border-t border-slate-100 pt-6 space-y-4">
                        <div>
                            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Community & Access
                            </h2>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Control user onboarding and article discussions
                            </p>
                        </div>
                        <Toggle
                            label="Allow User Registration"
                            description="Allow new users to sign up"
                            checked={currentValues.allowRegistration}
                            onChange={(checked) => setOverrides((prev) => ({ ...prev, allowRegistration: checked }))}
                        />
                        <Toggle
                            label="Enable Comments"
                            description="Allow comments on published posts"
                            checked={currentValues.commentsEnabled}
                            onChange={(checked) => setOverrides((prev) => ({ ...prev, commentsEnabled: checked }))}
                        />
                    </div>
                </CardBody>
            </Card>
        </PageWrapper>
    );
}

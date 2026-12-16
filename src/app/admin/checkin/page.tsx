"use client";

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarCheck, CheckCircle2, Flame, Loader2, Trophy } from "lucide-react";
import { motion } from "framer-motion";
import { spring } from "@/motion/transitions";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody } from "@/components/ui";
import { checkinApi } from "@/lib/api/checkin.api";
import { projectQueryKey } from "@/lib/query-keys";
import { toast } from "@/lib/toast";
import { cn, formatDate } from "@/lib/utils";

function toDateKey(input: string | Date): string {
    const d = typeof input === "string" ? new Date(input) : input;
    if (Number.isNaN(d.getTime())) return "";
    return d.toISOString().slice(0, 10);
}

export default function CheckinPage() {
    const queryClient = useQueryClient();

    const statusQuery = useQuery({
        queryKey: projectQueryKey(["checkin", "status"]),
        queryFn: async () => (await checkinApi.getStatus()).data,
    });

    const statsQuery = useQuery({
        queryKey: projectQueryKey(["checkin", "stats"]),
        queryFn: async () => (await checkinApi.getStats()).data,
    });

    const historyQuery = useQuery({
        queryKey: projectQueryKey(["checkin", "history"]),
        queryFn: async () => {
            const res = await checkinApi.getHistory(30, 0);
            const d = res.data;
            return Array.isArray(d) ? d : d?.items || [];
        },
    });

    const checkinMutation = useMutation({
        mutationFn: () => checkinApi.perform(),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["checkin"]) });
            toast.success("Daily check-in recorded!");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Check-in failed"),
    });

    const status = statusQuery.data;
    const stats = statsQuery.data;
    const history = useMemo(() => historyQuery.data || [], [historyQuery.data]);
    const checkedIn = Boolean(status?.checkedInToday ?? status?.hasCheckedInToday);
    const currentStreak = stats?.currentStreak ?? status?.streak ?? 0;

    const recent14Days = useMemo(() => {
        const checkedDates = new Set(
            history.map((item) => toDateKey(item.checkinDate || item.created_at || "")).filter(Boolean),
        );
        if (checkedIn) {
            checkedDates.add(toDateKey(new Date()));
        }
        const days: Array<{ key: string; label: string; checked: boolean; isToday: boolean }> = [];
        const today = new Date();
        for (let i = 13; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            const key = toDateKey(d);
            days.push({
                key,
                label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
                checked: checkedDates.has(key),
                isToday: i === 0,
            });
        }
        return days;
    }, [history, checkedIn]);

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Daily Check-in"
                description="Track daily check-ins, streaks, and activity history"
                icon={CalendarCheck}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Daily Check-in" },
                ]}
                actions={
                    <motion.div
                        animate={checkedIn ? { scale: [1, 1.05, 1] } : { scale: 1 }}
                        transition={spring}
                    >
                        <Button
                            icon={CheckCircle2}
                            disabled={checkedIn || statusQuery.isLoading}
                            isLoading={checkinMutation.isPending}
                            onClick={() => checkinMutation.mutate()}
                        >
                            {checkedIn ? "Checked In Today" : "Check In Now"}
                        </Button>
                    </motion.div>
                }
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                    <CardBody className="flex items-center justify-between">
                        <div>
                            <p className="text-xs font-medium uppercase text-slate-400">Today</p>
                            <p className="mt-1 text-lg font-bold text-slate-800">
                                {checkedIn ? "Completed" : "Pending"}
                            </p>
                        </div>
                        <Badge variant={checkedIn ? "success" : "warning"}>
                            {checkedIn ? "Checked In" : "Not Yet"}
                        </Badge>
                    </CardBody>
                </Card>

                <Card>
                    <CardBody className="flex items-center justify-between">
                        <div>
                            <p className="text-xs font-medium uppercase text-slate-400">Current Streak</p>
                            <p className="mt-1 text-2xl font-bold text-slate-800 tabular-nums">
                                {currentStreak} days
                            </p>
                        </div>
                        <motion.div
                            animate={
                                currentStreak > 0
                                    ? { scale: [1, 1.15, 1], rotate: [0, -6, 6, 0] }
                                    : { scale: 1 }
                            }
                            transition={{ ...spring, repeat: currentStreak > 0 ? 1 : 0 }}
                            className={cn(
                                "p-2.5 rounded-xl",
                                currentStreak > 0 ? "bg-amber-50 text-amber-500" : "bg-slate-100 text-slate-400",
                            )}
                        >
                            <Flame className="w-7 h-7" />
                        </motion.div>
                    </CardBody>
                </Card>

                <Card>
                    <CardBody className="flex items-center justify-between">
                        <div>
                            <p className="text-xs font-medium uppercase text-slate-400">Total Check-ins</p>
                            <p className="mt-1 text-2xl font-bold text-slate-800 tabular-nums">
                                {stats?.totalCheckins ?? history.length}
                            </p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#3525CD]/10 text-[#3525CD]">
                            <Trophy className="w-7 h-7" />
                        </div>
                    </CardBody>
                </Card>
            </div>

            <Card>
                <CardBody className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-slate-800">Last 14 Days Activity</h2>
                        <span className="text-xs text-slate-400 tabular-nums">
                            {recent14Days.filter((d) => d.checked).length} / 14 days
                        </span>
                    </div>
                    <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
                        {recent14Days.map((day) => (
                            <div
                                key={day.key}
                                title={`${day.label}: ${day.checked ? "Checked in" : "Missed"}`}
                                className={cn(
                                    "flex flex-col items-center justify-center rounded-lg border py-2 px-1 text-[10px] font-semibold transition-colors tabular-nums",
                                    day.checked
                                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                        : "border-slate-200 bg-slate-50 text-slate-400",
                                    day.isToday && "ring-2 ring-[#3525CD]/25",
                                )}
                            >
                                <span
                                    className={cn(
                                        "h-2.5 w-2.5 rounded-full mb-1",
                                        day.checked ? "bg-emerald-500" : "bg-slate-300",
                                    )}
                                />
                                <span>{day.key.slice(8)}</span>
                            </div>
                        ))}
                    </div>
                </CardBody>
            </Card>

            <Card>
                <CardBody className="space-y-4">
                    <h2 className="text-base font-semibold text-slate-800">Check-in History</h2>
                    {historyQuery.isLoading ? (
                        <div className="flex h-32 items-center justify-center">
                            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                        </div>
                    ) : history.length === 0 ? (
                        <p className="text-sm text-slate-400 py-8 text-center">No check-in history yet.</p>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {history.map((item) => (
                                <div key={item.id} className="flex items-center justify-between py-3 text-sm">
                                    <span className="font-medium text-slate-700 tabular-nums">
                                        {formatDate(item.checkinDate || item.created_at || "")}
                                    </span>
                                    <Badge variant="success" size="sm">
                                        Checked In
                                    </Badge>
                                </div>
                            ))}
                        </div>
                    )}
                </CardBody>
            </Card>
        </PageWrapper>
    );
}

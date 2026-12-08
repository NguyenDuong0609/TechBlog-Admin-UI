"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarCheck, CheckCircle2, Flame, Loader2, Trophy } from "lucide-react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody } from "@/components/ui";
import { checkinApi } from "@/lib/api/checkin.api";
import { projectQueryKey } from "@/lib/query-keys";
import { toast } from "@/lib/toast";
import { formatDate } from "@/lib/utils";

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
    const history = historyQuery.data || [];
    const checkedIn = Boolean(status?.checkedInToday ?? status?.hasCheckedInToday);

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
                    <Button
                        icon={CheckCircle2}
                        disabled={checkedIn || statusQuery.isLoading}
                        isLoading={checkinMutation.isPending}
                        onClick={() => checkinMutation.mutate()}
                    >
                        {checkedIn ? "Checked In Today" : "Check In Now"}
                    </Button>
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
                            <p className="mt-1 text-2xl font-bold text-slate-800">
                                {stats?.currentStreak ?? status?.streak ?? 0} days
                            </p>
                        </div>
                        <Flame className="w-8 h-8 text-amber-500" />
                    </CardBody>
                </Card>

                <Card>
                    <CardBody className="flex items-center justify-between">
                        <div>
                            <p className="text-xs font-medium uppercase text-slate-400">Total Check-ins</p>
                            <p className="mt-1 text-2xl font-bold text-slate-800">
                                {stats?.totalCheckins ?? history.length}
                            </p>
                        </div>
                        <Trophy className="w-8 h-8 text-indigo-600" />
                    </CardBody>
                </Card>
            </div>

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
                                    <span className="font-medium text-slate-700">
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


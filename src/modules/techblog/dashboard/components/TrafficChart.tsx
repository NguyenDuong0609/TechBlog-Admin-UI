"use client";

import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip as ChartTooltip,
    Legend,
} from "recharts";
import { motion } from "framer-motion";
import { fadeInUp } from "@/motion/variants";
import { formatNumber } from "@/lib/utils";

export interface ChartDataPoint {
    name: string;
    views: number;
    reads: number;
}

interface TrafficChartProps {
    data: ChartDataPoint[];
}

interface TooltipPayloadItem {
    name?: string;
    value?: number;
    color?: string;
}

function CustomTrafficTooltip({
    active,
    payload,
    label,
}: {
    active?: boolean;
    payload?: TooltipPayloadItem[];
    label?: string;
}) {
    if (!active || !payload || payload.length === 0) return null;

    return (
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-lg shadow-slate-900/5 text-xs">
            <p className="font-bold text-slate-900 mb-1.5 tabular-nums">{label}</p>
            <div className="space-y-1">
                {payload.map((entry, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-4">
                        <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                            <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: entry.color }}
                            />
                            {entry.name}
                        </span>
                        <span className="font-bold text-slate-900 tabular-nums">
                            {formatNumber(entry.value ?? 0)}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function TrafficChart({ data }: TrafficChartProps) {
    return (
        <motion.div
            variants={fadeInUp}
            initial="initial"
            animate="animate"
            className="h-80 w-full pt-2 tabular-nums"
        >
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} barGap={4} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                        dataKey="name"
                        axisLine={{ stroke: "#e2e8f0" }}
                        tickLine={false}
                        tick={{ fill: "#64748b", fontSize: 11, fontWeight: 600 }}
                        dy={8}
                        interval="preserveStartEnd"
                    />
                    <YAxis
                        axisLine={false}
                        tickLine={false}
                        width={46}
                        allowDecimals={false}
                        tickFormatter={(value: number) => formatNumber(value)}
                        tick={{ fill: "#64748b", fontSize: 11, fontWeight: 600 }}
                    />
                    <ChartTooltip
                        cursor={{ fill: "#f1f5f9", opacity: 0.7 }}
                        content={<CustomTrafficTooltip />}
                    />
                    <Legend
                        verticalAlign="top"
                        align="right"
                        height={36}
                        iconType="circle"
                        iconSize={8}
                        wrapperStyle={{
                            fontSize: "11px",
                            fontWeight: 700,
                            letterSpacing: "0.02em",
                            color: "#475569",
                        }}
                    />
                    <Bar
                        dataKey="views"
                        name="Daily Views"
                        fill="#4f46e5"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={28}
                        animationDuration={200}
                        animationEasing="ease-out"
                    />
                    <Bar
                        dataKey="reads"
                        name="Engaged Reactions"
                        fill="#06b6d4"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={28}
                        animationDuration={200}
                        animationEasing="ease-out"
                    />
                </BarChart>
            </ResponsiveContainer>
        </motion.div>
    );
}

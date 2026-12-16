"use client";

import { useEffect } from "react";
import { FileText, ShoppingBag, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProjectId } from "@/modules/project-modules";

interface SiteSelectorCardsProps {
    projects: Array<{ id: ProjectId; name: string }>;
    value: ProjectId;
    onChange: (projectId: ProjectId) => void;
    label?: string;
}

const SITE_META: Record<string, { subtitle: string; icon: typeof FileText }> = {
    techblog: { subtitle: "Editorial", icon: FileText },
    furniture: { subtitle: "Commerce", icon: ShoppingBag },
};

export function SiteSelectorCards({
    projects,
    value,
    onChange,
    label = "Workspace Site",
}: SiteSelectorCardsProps) {
    useEffect(() => {
        if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("auth-site-change", { detail: value }));
        }
    }, [value]);

    return (
        <div className="space-y-2">
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                {label}
            </span>
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={label}>
                {projects.map((project) => {
                    const isSelected = project.id === value;
                    const isFurniture = project.id === "furniture";
                    const meta = SITE_META[project.id] ?? {
                        subtitle: "Workspace",
                        icon: FileText,
                    };
                    const Icon = meta.icon;

                    return (
                        <button
                            key={project.id}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() => onChange(project.id)}
                            className={cn(
                                "relative flex items-start gap-3 rounded-xl p-3 text-left transition-all duration-200 focus:outline-none focus:ring-2",
                                isSelected
                                    ? isFurniture
                                        ? "border-2 border-amber-700 bg-amber-50/80 ring-2 ring-amber-500/15 shadow-sm focus:ring-amber-500/30"
                                        : "border-2 border-indigo-600 bg-indigo-50/80 ring-2 ring-indigo-500/15 shadow-sm focus:ring-indigo-500/30"
                                    : "border border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50 focus:ring-indigo-500/20",
                            )}
                        >
                            <div
                                className={cn(
                                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors",
                                    isSelected
                                        ? isFurniture
                                            ? "border-amber-600 bg-amber-700 text-white"
                                            : "border-indigo-500 bg-indigo-600 text-white"
                                        : "border-slate-300 bg-slate-100 text-slate-600",
                                )}
                            >
                                <Icon size={17} />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p
                                    className={cn(
                                        "text-xs font-bold truncate",
                                        isSelected ? "text-slate-900" : "text-slate-700",
                                    )}
                                >
                                    {project.name}
                                </p>
                                <p className="text-[11px] font-medium text-slate-500 truncate">
                                    {meta.subtitle}
                                </p>
                            </div>
                            {isSelected && (
                                <CheckCircle2
                                    size={14}
                                    className={cn(
                                        "absolute right-2.5 top-2.5",
                                        isFurniture ? "text-amber-700" : "text-indigo-600",
                                    )}
                                />
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}


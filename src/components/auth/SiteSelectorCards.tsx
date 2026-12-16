"use client";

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
    return (
        <div className="space-y-2">
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                {label}
            </span>
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={label}>
                {projects.map((project) => {
                    const isSelected = project.id === value;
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
                                "relative flex items-start gap-3 rounded-xl border p-3 text-left transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20",
                                isSelected
                                    ? "border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/15 shadow-sm"
                                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70",
                            )}
                        >
                            <div
                                className={cn(
                                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors",
                                    isSelected
                                        ? "border-blue-200 bg-blue-600 text-white"
                                        : "border-slate-200 bg-slate-50 text-slate-500",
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
                                    className="absolute right-2.5 top-2.5 text-blue-600"
                                />
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}


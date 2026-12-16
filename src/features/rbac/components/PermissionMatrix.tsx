"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Card, Badge } from "@/components/ui";
import { CheckCircle2, FileText, TrendingUp, Settings } from "lucide-react";
import type { PermissionGroup } from "../types";

const groupIcons: Record<string, React.ElementType> = {
    FileText,
    TrendingUp,
    Settings,
};

interface PermissionMatrixProps {
    permissionGroups: PermissionGroup[];
    activePermissions: Record<string, boolean>;
    isSystemRole: boolean;
    isReviewMode: boolean;
    onTogglePermission: (permissionId: string) => void;
    onToggleGroup: (groupItems: { id: string }[]) => void;
}

export function PermissionMatrix({
    permissionGroups,
    activePermissions,
    isSystemRole,
    isReviewMode,
    onTogglePermission,
    onToggleGroup,
}: PermissionMatrixProps) {
    const isReadOnly = isReviewMode || isSystemRole;

    return (
        <div className="space-y-6">
            {permissionGroups.map((group) => {
                const GroupIcon = groupIcons[group.icon] || FileText;
                const allEnabled = group.items.every((i) => activePermissions[i.id]);
                const someEnabled = group.items.some((i) => activePermissions[i.id]);

                return (
                    <Card key={group.groupName} className="border-slate-200/80 shadow-sm rounded-xl overflow-hidden group/card relative">
                        <div className="px-6 py-4 bg-slate-50/50 border-b border-slate-100 flex items-center justify-between group-hover/card:bg-slate-50 transition-colors">
                            <div className="flex items-center gap-3">
                                <div className="p-1.5 bg-white rounded-lg border border-slate-200 shadow-sm">
                                    <GroupIcon size={14} className="text-slate-500" />
                                </div>
                                <div>
                                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                                        {group.groupName}
                                    </h4>
                                    <p className="text-[9px] text-slate-400 mt-0.5">
                                        {group.items.filter((i) => activePermissions[i.id]).length} of {group.items.length} enabled
                                    </p>
                                </div>
                            </div>

                            {!isReadOnly && (
                                <button
                                    type="button"
                                    onClick={() => onToggleGroup(group.items)}
                                    className="text-[10px] font-bold text-indigo-600 hover:text-indigo-700"
                                >
                                    {allEnabled ? "Deselect all" : someEnabled ? "Select all" : "Enable all"}
                                </button>
                            )}
                        </div>

                        <div className="divide-y divide-slate-100">
                            {group.items.map((item) => {
                                const enabled = !!activePermissions[item.id];
                                return (
                                    <div
                                        key={item.id}
                                        className="px-6 py-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors"
                                    >
                                        <div className="pr-4">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-semibold text-slate-800">{item.label}</span>
                                                {item.critical && (
                                                    <Badge variant="warning" size="sm">
                                                        Critical
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="text-xs text-slate-500 mt-0.5">{item.description}</p>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={isReadOnly}
                                            onClick={() => onTogglePermission(item.id)}
                                            className={cn(
                                                "w-11 h-6 rounded-full transition-colors relative flex items-center px-1",
                                                enabled ? "bg-indigo-600" : "bg-slate-200",
                                                isReadOnly && "opacity-50 cursor-not-allowed"
                                            )}
                                        >
                                            <span
                                                className={cn(
                                                    "w-4 h-4 rounded-full bg-white shadow transition-transform flex items-center justify-center",
                                                    enabled ? "translate-x-5" : "translate-x-0"
                                                )}
                                            >
                                                {enabled && <CheckCircle2 size={10} className="text-indigo-600" />}
                                            </span>
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    </Card>
                );
            })}
            {permissionGroups.length === 0 && (
                <div className="p-8 text-center text-sm text-slate-400 bg-white rounded-xl border border-slate-200">
                    No permissions configured in the backend.
                </div>
            )}
        </div>
    );
}

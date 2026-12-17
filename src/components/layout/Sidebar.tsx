"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useSidebar } from "@/hooks/useSidebar";
import {
    buildMenuGroups,
    type MenuItem as AdminModule,
} from "@/lib/constants/menu";
import { useAuthStore } from "@/store/auth.store";
import {
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ShieldAlert,
    ShieldCheck,
    X,
} from "lucide-react";
import { useReviewMode } from "@/providers/ReviewModeProvider";
import { motion, AnimatePresence } from "framer-motion";
import {
    sidebarVariants,
    containerVariants,
    listItem,
    transition,
} from "@/motion/variants";

/**
 * Logo component for the sidebar
 */
function Logo({
    collapsed,
    projectId,
    projectName,
    home,
}: {
    collapsed: boolean;
    projectId: string | null;
    projectName: string;
    home: string;
}) {
    const isFurniture = projectId === "furniture";
    const planeSubtitle = isFurniture ? "Commerce Plane" : "Editorial Plane";

    return (
        <Link
            href={home}
            className={cn(
                "flex items-center mx-4 my-6 overflow-hidden",
                "transition-all duration-300",
            )}
        >
            <div
                className={cn(
                    "flex items-center justify-center flex-shrink-0",
                    "w-10 h-10 rounded-xl shadow-sm border",
                    isFurniture
                        ? "bg-gradient-to-br from-amber-600 to-orange-700 text-white border-amber-500/70"
                        : "bg-gradient-to-br from-indigo-600 to-blue-700 text-white border-indigo-500/70",
                )}
            >
                {isFurniture ? (
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-5 h-5"
                        aria-hidden="true"
                    >
                        <path d="M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3" />
                        <path d="M3 16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-9a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z" />
                        <path d="M5 18v2" />
                        <path d="M19 18v2" />
                    </svg>
                ) : (
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-5 h-5"
                        aria-hidden="true"
                    >
                        <path d="M12 19l7-7 3 3-7 7-3-3z" />
                        <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
                        <path d="M2 2l7.586 7.586" />
                        <circle cx="11" cy="11" r="2" />
                    </svg>
                )}
            </div>
            <AnimatePresence>
                {!collapsed && (
                    <motion.div
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: "auto" }}
                        exit={{ opacity: 0, width: 0 }}
                        transition={transition}
                        className="ml-3 overflow-hidden whitespace-nowrap"
                    >
                        <div className="flex items-center gap-2">
                            <h1 className="text-sm font-bold text-white tracking-tight">
                                {projectName}
                            </h1>
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/25 border border-emerald-400/50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-200">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                Active
                            </span>
                        </div>
                        <p className="text-[10px] text-slate-300 font-semibold uppercase tracking-wider mt-0.5">
                            {planeSubtitle}
                        </p>
                    </motion.div>
                )}
            </AnimatePresence>
        </Link>
    );
}

/**
 * Navigation menu item component
 */
function NavItem({
    item,
    isActive,
    collapsed,
    isFurniture,
    onNavigate,
}: {
    item: AdminModule;
    isActive: boolean;
    collapsed: boolean;
    isFurniture?: boolean;
    onNavigate?: () => void;
}) {
    const Icon = item.icon;

    return (
        <motion.div variants={listItem}>
            <Link
                href={item.href}
                onClick={onNavigate}
                className={cn(
                    "group relative flex items-center gap-3",
                    "mx-3 px-3 py-2.5 rounded-xl",
                    "transition-all duration-200",
                    !isActive && "text-slate-200 hover:bg-white/10 hover:text-white",
                )}
            >
                {isActive && (
                    <motion.div
                        layoutId="activeNav"
                        className={cn(
                            "absolute inset-0 rounded-xl shadow-md border backdrop-blur-sm",
                            isFurniture
                                ? "bg-gradient-to-r from-amber-700/80 to-stone-700/85 border-amber-400/50"
                                : "bg-gradient-to-r from-indigo-600/85 to-slate-700/85 border-indigo-400/50",
                        )}
                        transition={transition}
                    />
                )}

                <span className="relative z-10 flex items-center gap-3 w-full">
                    <Icon
                        size={18}
                        className={cn(
                            "flex-shrink-0 transition-colors duration-200",
                            isActive
                                ? "text-white"
                                : "text-slate-300 group-hover:text-white",
                        )}
                    />

                    <AnimatePresence>
                        {!collapsed && (
                            <motion.span
                                initial={{ opacity: 0, width: 0 }}
                                animate={{ opacity: 1, width: "auto" }}
                                exit={{ opacity: 0, width: 0 }}
                                transition={transition}
                                className={cn(
                                    "font-bold text-[13px] whitespace-nowrap transition-colors duration-200",
                                    isActive
                                        ? "text-white"
                                        : "text-slate-200 group-hover:text-white",
                                )}
                            >
                                {item.label}
                            </motion.span>
                        )}
                    </AnimatePresence>

                    {item.badge && !collapsed && (
                        <span
                            className={cn(
                                "ml-auto px-1.5 py-0.5 text-[10px] font-bold rounded-md",
                                isActive
                                    ? "bg-indigo-50 text-indigo-600"
                                    : "bg-slate-200 text-slate-500",
                            )}
                        >
                            {item.badge}
                        </span>
                    )}
                </span>

                {/* Tooltip for collapsed state */}
                {collapsed && (
                    <div
                        className={cn(
                            "absolute left-full ml-3 px-3 py-2",
                            "bg-slate-900 text-white text-xs font-bold rounded-lg",
                            "shadow-xl shadow-slate-900/20",
                            "opacity-0 invisible",
                            "group-hover:opacity-100 group-hover:visible",
                            "transition-all duration-200",
                            "whitespace-nowrap z-50 capitalize",
                        )}
                    >
                        {item.label}
                    </div>
                )}
            </Link>
        </motion.div>
    );
}

/**
 * Shared inner content for desktop sidebar and mobile drawer
 */
function SidebarContent({
    collapsed,
    isMobile = false,
    onCloseMobile,
    onToggleCollapse,
}: {
    collapsed: boolean;
    isMobile?: boolean;
    onCloseMobile?: () => void;
    onToggleCollapse?: () => void;
}) {
    const pathname = usePathname();
    const { isReviewMode, toggleReviewMode } = useReviewMode();
    const { user, projectId, modules, home } = useAuthStore();
    const menuGroups = buildMenuGroups(modules, user?.permissions);
    const projectName = projectId === "furniture" ? "Furniture" : "TechBlog";
    const homePath =
        home ?? (projectId === "furniture" ? "/admin/products" : "/admin/dashboard");

    const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

    // Collapse Platform group by default on shorter laptop viewports unless active route is inside it
    useEffect(() => {
        const isShortViewport = typeof window !== "undefined" && window.innerHeight <= 820;
        setOpenGroups((prev) => {
            const next: Record<string, boolean> = { ...prev };
            for (const group of menuGroups) {
                const hasActiveItem = group.items.some(
                    (item) =>
                        pathname === item.href ||
                        (item.href !== "/admin/dashboard" &&
                            pathname.startsWith(item.href + "/")),
                );
                if (next[group.title] === undefined) {
                    next[group.title] =
                        group.title === "Platform" && isShortViewport && !hasActiveItem
                            ? false
                            : true;
                } else if (hasActiveItem) {
                    next[group.title] = true;
                }
            }
            return next;
        });
    }, [menuGroups.length, pathname]); // eslint-disable-line react-hooks/exhaustive-deps

    const toggleGroup = (title: string) => {
        setOpenGroups((prev) => ({
            ...prev,
            [title]: !(prev[title] ?? true),
        }));
    };

    const isFurniture = projectId === "furniture";

    return (
        <div className="relative h-full flex flex-col w-full text-white overflow-hidden">
            {/* Muted Balanced Frosted Glass Layer (below curves so curves stay sharp) */}
            <div
                aria-hidden="true"
                className={cn(
                    "pointer-events-none absolute inset-0 z-0 backdrop-blur-xl",
                    isFurniture
                        ? "bg-gradient-to-b from-stone-800/95 via-stone-800/90 to-amber-950/90"
                        : "bg-gradient-to-b from-slate-800/95 via-slate-800/90 to-indigo-950/90",
                )}
            />
            {/* Sharp Admin Bezier Curves Layer (above backdrop-blur) */}
            <svg
                aria-hidden="true"
                viewBox="0 0 260 800"
                fill="none"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
            >
                <path
                    d="M-35 130 C 70 55, 185 215, 295 135"
                    stroke={isFurniture ? "#F59E0B" : "#818CF8"}
                    strokeWidth="1.5"
                    strokeOpacity="0.28"
                />
                <path
                    d="M-25 360 C 95 275, 165 455, 295 385"
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                    strokeOpacity="0.14"
                />
                <path
                    d="M-35 620 C 75 545, 185 705, 295 625"
                    stroke={isFurniture ? "#F59E0B" : "#818CF8"}
                    strokeWidth="1.5"
                    strokeOpacity="0.24"
                />
                <path
                    d="M-20 755 C 90 695, 195 795, 290 735"
                    stroke="#FFFFFF"
                    strokeWidth="1.1"
                    strokeOpacity="0.12"
                />
            </svg>
            {/* Header */}
            <div className="relative z-10 flex items-center justify-between border-b border-white/15">
                <Logo
                    collapsed={collapsed}
                    projectId={projectId}
                    projectName={projectName}
                    home={homePath}
                />
                {isMobile && onCloseMobile && (
                    <button
                        type="button"
                        onClick={onCloseMobile}
                        className="mr-4 p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                        aria-label="Close sidebar"
                    >
                        <X size={18} />
                    </button>
                )}
            </div>

            {/* Navigation */}
            <nav className="relative z-10 flex-1 py-2 overflow-y-auto overflow-x-hidden scrollbar-hide">
                <motion.div
                    variants={containerVariants}
                    initial="initial"
                    animate="animate"
                    className="space-y-3"
                >
                    {menuGroups.map((group) => {
                        const isGroupOpen = openGroups[group.title] ?? true;

                        return (
                            <div key={group.title} className="space-y-1">
                                {!collapsed ? (
                                    <button
                                        type="button"
                                        onClick={() => toggleGroup(group.title)}
                                        aria-expanded={isGroupOpen}
                                        className="w-full flex items-center justify-between px-6 py-1.5 mt-3 first:mt-0 text-[11px] uppercase tracking-wider font-bold text-slate-300/85 hover:text-white transition-colors"
                                    >
                                        <span>{group.title}</span>
                                        <ChevronDown
                                            size={13}
                                            className={cn(
                                                "transition-transform duration-200",
                                                isGroupOpen ? "rotate-0" : "-rotate-90",
                                            )}
                                        />
                                    </button>
                                ) : (
                                    <div className="h-px bg-white/15 mx-4 my-4" />
                                )}

                                {collapsed ? (
                                    <div className="space-y-1">
                                        {group.items.map((item) => (
                                            <NavItem
                                                key={item.href}
                                                item={item}
                                                isActive={
                                                    pathname === item.href ||
                                                    (item.href !== "/admin/dashboard" &&
                                                        pathname.startsWith(item.href + "/"))
                                                }
                                                collapsed={collapsed}
                                                isFurniture={projectId === "furniture"}
                                                onNavigate={isMobile ? onCloseMobile : undefined}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <AnimatePresence initial={false}>
                                        {isGroupOpen && (
                                            <motion.div
                                                key={`${group.title}-items`}
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: "auto", opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                transition={transition}
                                                layout
                                                className="overflow-hidden space-y-1"
                                            >
                                                {group.items.map((item) => (
                                                    <NavItem
                                                        key={item.href}
                                                        item={item}
                                                        isActive={
                                                            pathname === item.href ||
                                                            (item.href !== "/admin/dashboard" &&
                                                                pathname.startsWith(item.href + "/"))
                                                        }
                                                        collapsed={collapsed}
                                                        isFurniture={projectId === "furniture"}
                                                        onNavigate={isMobile ? onCloseMobile : undefined}
                                                    />
                                                ))}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                )}
                            </div>
                        );
                    })}
                </motion.div>
            </nav>

            {/* Footer Actions */}
            <div className="relative z-10 p-4 border-t border-white/15 space-y-3">
                {/* Review Mode Toggle - Only on TechBlog */}
                {projectId === "techblog" && (
                    <div className="relative group">
                        <button
                            type="button"
                            onClick={toggleReviewMode}
                            className={cn(
                                "w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-300",
                                isReviewMode
                                    ? "bg-amber-500/20 text-amber-200 border border-amber-400/40 shadow-xs"
                                    : "bg-white/10 text-slate-100 hover:bg-white/15 border border-white/20 shadow-xs",
                            )}
                        >
                            {isReviewMode ? (
                                <ShieldCheck size={18} className="text-amber-600 shrink-0" />
                            ) : (
                                <ShieldAlert size={18} className="shrink-0" />
                            )}
                            {!collapsed && (
                                <div className="flex flex-col items-start leading-none">
                                    <span className="text-[11px] font-bold uppercase tracking-tight">
                                        {isReviewMode ? "Safe Mode Active" : "Authoring Mode"}
                                    </span>
                                    <span className="text-[9px] font-medium opacity-60 mt-0.5">
                                        {isReviewMode
                                            ? "Read-only access"
                                            : "Full access enabled"}
                                    </span>
                                </div>
                            )}
                        </button>
                    </div>
                )}

                {/* Collapse toggle - Desktop only */}
                {!isMobile && onToggleCollapse && (
                    <button
                        type="button"
                        onClick={onToggleCollapse}
                        className={cn(
                            "w-full flex items-center justify-center gap-2",
                            "px-3 py-2.5 rounded-xl",
                            "text-slate-300 hover:bg-white/10 hover:text-white hover:border-white/20 border border-transparent transition-all duration-200",
                        )}
                    >
                        {collapsed ? (
                            <ChevronRight size={18} />
                        ) : (
                            <>
                                <ChevronLeft size={18} />
                                <span className="text-xs font-bold uppercase tracking-wider">
                                    Minimize Sidebar
                                </span>
                            </>
                        )}
                    </button>
                )}
            </div>
        </div>
    );
}

/**
 * Main sidebar component
 * Collapsible navigation on desktop + smooth slide-in drawer on mobile
 */
export function Sidebar() {
    const { isCollapsed, isOpen, toggleCollapse, setOpen } = useSidebar();

    return (
        <>
            {/* Mobile overlay + smooth slide-in drawer */}
            <AnimatePresence>
                {isOpen && (
                    <>
                        <motion.div
                            key="sidebar-backdrop"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={transition}
                            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden"
                            onClick={() => setOpen(false)}
                        />
                        <motion.aside
                            key="sidebar-mobile-drawer"
                            initial={{ x: "-100%" }}
                            animate={{ x: 0 }}
                            exit={{ x: "-100%" }}
                            transition={transition}
                            className="fixed top-0 left-0 z-50 h-full w-64 border-r border-slate-700/80 shadow-xl flex flex-col lg:hidden"
                        >
                            <SidebarContent
                                collapsed={false}
                                isMobile
                                onCloseMobile={() => setOpen(false)}
                            />
                        </motion.aside>
                    </>
                )}
            </AnimatePresence>

            {/* Desktop Sidebar */}
            <motion.aside
                initial={false}
                animate={isCollapsed ? "collapsed" : "expanded"}
                variants={sidebarVariants}
                className="hidden lg:flex flex-col shrink-0 border-r border-slate-700/80 shadow-sm"
            >
                <SidebarContent
                    collapsed={isCollapsed}
                    onToggleCollapse={toggleCollapse}
                />
            </motion.aside>
        </>
    );
}

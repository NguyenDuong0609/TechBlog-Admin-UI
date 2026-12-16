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
    const badgeCode = isFurniture ? "FN" : "TB";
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
                    "w-10 h-10 rounded-xl font-bold text-xs tracking-wider shadow-sm",
                    isFurniture
                        ? "bg-amber-600 text-white"
                        : "bg-indigo-600 text-white",
                )}
            >
                {badgeCode}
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
                            <h1 className="text-sm font-bold text-slate-900 tracking-tight">
                                {projectName}
                            </h1>
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                Active
                            </span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">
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
    onNavigate,
}: {
    item: AdminModule;
    isActive: boolean;
    collapsed: boolean;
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
                    !isActive && "hover:bg-slate-100/80",
                )}
            >
                {isActive && (
                    <motion.div
                        layoutId="activeNav"
                        className="absolute inset-0 bg-slate-50 border border-slate-200/90 shadow-sm rounded-xl ring-2 ring-indigo-500/5"
                        transition={transition}
                    />
                )}

                <span className="relative z-10 flex items-center gap-3 w-full">
                    <Icon
                        size={18}
                        className={cn(
                            "flex-shrink-0 transition-colors duration-200",
                            isActive
                                ? "text-indigo-600"
                                : "text-slate-400 group-hover:text-slate-600",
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
                                        ? "text-slate-900"
                                        : "text-slate-500 group-hover:text-slate-800",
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

    return (
        <div className="h-full flex flex-col w-full bg-white text-slate-900">
            {/* Header */}
            <div className="flex items-center justify-between">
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
                        className="mr-4 p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                        aria-label="Close sidebar"
                    >
                        <X size={18} />
                    </button>
                )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 py-2 overflow-y-auto overflow-x-hidden scrollbar-hide">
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
                                        className="w-full flex items-center justify-between px-6 py-1.5 mt-3 first:mt-0 text-[11px] uppercase tracking-[0.15em] font-extrabold text-slate-400/90 hover:text-slate-600 transition-colors"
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
                                    <div className="h-px bg-slate-100 mx-4 my-4" />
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
            <div className="p-4 border-t border-slate-100 space-y-3">
                {/* Review Mode Toggle - Only on TechBlog */}
                {projectId === "techblog" && (
                    <div className="relative group">
                        <button
                            type="button"
                            onClick={toggleReviewMode}
                            className={cn(
                                "w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-300",
                                isReviewMode
                                    ? "bg-amber-50 text-amber-700 border border-amber-100"
                                    : "bg-white text-slate-500 hover:bg-slate-100 border border-slate-200/50 shadow-sm",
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
                            "text-slate-400 hover:bg-slate-50 hover:text-slate-600 hover:border-slate-200 border border-transparent transition-all duration-200",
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
                            className="fixed top-0 left-0 z-50 h-full w-64 bg-white border-r border-slate-200/80 shadow-xl flex flex-col lg:hidden"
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
                className="hidden lg:flex flex-col shrink-0 bg-white border-r border-slate-200/80"
            >
                <SidebarContent
                    collapsed={isCollapsed}
                    onToggleCollapse={toggleCollapse}
                />
            </motion.aside>
        </>
    );
}

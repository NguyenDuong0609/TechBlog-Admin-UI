"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Compass, Layers, Lock, Server, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import { fadeInUp } from "@/motion/variants";
import { cn } from "@/lib/utils";
import type { ProjectId } from "@/modules/project-modules";

export default function AuthLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [activeSite, setActiveSite] = useState<ProjectId>("techblog");

    useEffect(() => {
        const handler = (event: Event) => {
            const detail = (event as CustomEvent<ProjectId>).detail;
            if (detail === "techblog" || detail === "furniture") {
                setActiveSite(detail);
            }
        };
        window.addEventListener("auth-site-change", handler);
        return () => window.removeEventListener("auth-site-change", handler);
    }, []);

    const isFurniture = activeSite === "furniture";

    const siteHighlights = isFurniture
        ? {
              badge: "Furniture Commerce Plane",
              headline: "Manage catalog, orders, and SePay reconciliation in one place.",
              subtext:
                  "Dedicated commerce workspace with real-time order fulfillment, return approvals, and inventory tracking.",
              modulesValue: "13 Commerce Modules",
              modulesDesc: "Products, Orders, Payments, Shipping, Reports & Queues",
              isolationDesc: "Signed session cookie scoped strictly to Furniture API",
          }
        : {
              badge: "TechBlog Editorial Plane",
              headline: "Publish, moderate, and measure editorial performance at scale.",
              subtext:
                  "Unified editorial workspace for articles, series, flash cards, SEO audits, and RBAC governance.",
              modulesValue: "18 Editorial Modules",
              modulesDesc: "Posts, Series, Content Sources, SEO, Analytics & RBAC",
              isolationDesc: "Signed session cookie scoped strictly to TechBlog API",
          };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 min-h-screen font-sans bg-slate-100">
            {/* Left Column: Glass-Gradient Feature Panel + Subtle Admin Curves */}
            <div
                className={cn(
                    "hidden lg:flex flex-col justify-between p-12 text-white relative overflow-hidden transition-colors duration-500 backdrop-blur-md",
                    isFurniture
                        ? "bg-gradient-to-br from-slate-900 via-slate-900 to-amber-900"
                        : "bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-900",
                )}
            >
                {/* Subtle Admin Bezier Curves */}
                <svg
                    aria-hidden="true"
                    viewBox="0 0 800 900"
                    fill="none"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
                >
                    <path
                        d="M-80 180 C 160 60, 480 280, 880 120"
                        stroke={isFurniture ? "#F59E0B" : "#818CF8"}
                        strokeWidth="1.5"
                        strokeOpacity="0.4"
                    />
                    <path
                        d="M-60 470 C 200 340, 520 580, 880 420"
                        stroke="#FFFFFF"
                        strokeWidth="1.2"
                        strokeOpacity="0.18"
                    />
                    <path
                        d="M-80 760 C 180 650, 540 840, 880 710"
                        stroke={isFurniture ? "#F59E0B" : "#818CF8"}
                        strokeWidth="1.5"
                        strokeOpacity="0.32"
                    />
                </svg>

                <div className="relative z-10 flex items-center justify-between">
                    <span
                        className={cn(
                            "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold tracking-wide backdrop-blur-md",
                            isFurniture
                                ? "bg-amber-700/35 border-amber-400/50 text-amber-100"
                                : "bg-indigo-600/35 border-indigo-400/50 text-indigo-100",
                        )}
                    >
                        <ShieldCheck size={14} />
                        {siteHighlights.badge}
                    </span>
                    <span className="text-xs font-mono text-slate-300">v1.0 · Control Plane</span>
                </div>

                <div className="relative z-10 space-y-6 max-w-lg my-auto py-12">
                    <h2 className="text-3xl font-bold tracking-tight leading-snug text-white">
                        {siteHighlights.headline}
                    </h2>
                    <p className="text-sm text-slate-300 leading-relaxed">
                        {siteHighlights.subtext}
                    </p>

                    <div className="grid grid-cols-1 gap-4 pt-2">
                        <div className="rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md p-5 flex items-start gap-4 shadow-lg">
                            <div
                                className={cn(
                                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm",
                                    isFurniture
                                        ? "bg-gradient-to-br from-amber-500 to-amber-700 text-white"
                                        : "bg-gradient-to-br from-indigo-500 to-indigo-700 text-white",
                                )}
                            >
                                <Layers size={18} />
                            </div>
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
                                    Active Modules
                                </p>
                                <p className="text-base font-bold text-white mt-0.5">
                                    {siteHighlights.modulesValue}
                                </p>
                                <p className="text-xs text-slate-200 mt-0.5">
                                    {siteHighlights.modulesDesc}
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md p-5 shadow-lg">
                                <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                                    <Lock size={14} />
                                    Strict Isolation
                                </div>
                                <p className="text-sm font-bold text-white mt-2">
                                    Strict Module Isolation
                                </p>
                                <p className="text-xs text-slate-200 mt-1">
                                    {siteHighlights.isolationDesc}
                                </p>
                            </div>

                            <div className="rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md p-5 shadow-lg">
                                <div className="flex items-center gap-2 text-sky-300 text-xs font-bold uppercase tracking-wider">
                                    <Server size={14} />
                                    Proxy Gateway
                                </div>
                                <p className="text-sm font-bold text-white mt-2">
                                    API Proxy :3000
                                </p>
                                <p className="text-xs text-slate-200 mt-1">
                                    Server-side token refresh &amp; /api/proxy/* routing
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="relative z-10 flex items-center justify-between text-xs text-slate-300 border-t border-white/15 pt-5">
                    <span>Enterprise Admin Architecture</span>
                    <span>Encrypted Session · RBAC Guarded</span>
                </div>
            </div>

            {/* Right Column: Crisp Form Workspace */}
            <div className="flex flex-col items-center justify-center p-6 sm:p-10 bg-white border-l border-slate-300 relative">
                <motion.div
                    variants={fadeInUp}
                    initial="initial"
                    animate="animate"
                    className="mb-6 text-center"
                >
                    <Link href="/" className="group inline-flex flex-col items-center gap-2">
                        <div
                            className={cn(
                                "p-2.5 rounded-xl border border-slate-300 shadow-sm transition-colors duration-300",
                                isFurniture
                                    ? "bg-gradient-to-br from-amber-600 to-amber-800 text-white"
                                    : "bg-gradient-to-br from-indigo-600 to-indigo-800 text-white",
                            )}
                        >
                            <Compass size={22} />
                        </div>
                        <div className="text-center">
                            <span className="text-base font-bold tracking-tight text-slate-900 block leading-tight">
                                Workspace Control Plane
                            </span>
                            <span className="text-xs font-medium text-slate-500 block mt-0.5">
                                Multi-Site Admin Portal
                            </span>
                        </div>
                    </Link>
                </motion.div>

                <motion.div
                    variants={fadeInUp}
                    initial="initial"
                    animate="animate"
                    className="w-full max-w-[440px]"
                >
                    {children}
                </motion.div>

                <div className="mt-8 text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">
                    Protected Workspace Environment
                </div>
            </div>
        </div>
    );
}

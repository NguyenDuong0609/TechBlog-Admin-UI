"use client";

import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";
import { scaleIn } from "@/motion/variants";
import { useAuthStore } from "@/store/auth.store";

export default function ForbiddenPage() {
    const { projectId, home } = useAuthStore();
    const homeHref =
        home ?? (projectId === "furniture" ? "/admin/products" : "/admin/dashboard");
    const siteName = projectId === "furniture" ? "Furniture" : "TechBlog";

    return (
        <div className="flex min-h-[60vh] items-center justify-center px-4 py-12">
            <motion.section
                variants={scaleIn}
                initial="initial"
                animate="animate"
                className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm"
            >
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-600">
                    <ShieldAlert size={28} />
                </div>

                <span className="mt-5 inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Access Restricted · {siteName}
                </span>

                <h1 className="mt-3 text-xl font-bold tracking-tight text-slate-900">
                    Module unavailable
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">
                    This section is either disabled for the{" "}
                    <span className="font-semibold text-slate-700">{siteName}</span>{" "}
                    workspace or your current account lacks the required permissions.
                </p>

                <div className="mt-6 flex justify-center">
                    <Link
                        href={homeHref}
                        className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slate-800"
                    >
                        <ArrowLeft size={16} />
                        Back to {siteName} Home
                    </Link>
                </div>
            </motion.section>
        </div>
    );
}

"use client";

import dynamic from "next/dynamic";
import { useAuthStore } from "@/store/auth.store";

const FurnitureCustomersPage = dynamic(
    () => import("@/modules/furniture/pages/CustomersPage"),
);

function ModuleUnavailable() {
    return (
        <section className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h1 className="text-xl font-bold text-slate-900">Access unavailable</h1>
            <p className="mt-2 text-sm text-slate-500">
                This module is not available for the current project or account.
            </p>
        </section>
    );
}

export default function CustomersPage() {
    const projectId = useAuthStore((state) => state.projectId);
    if (projectId !== "furniture") return <ModuleUnavailable />;
    return <FurnitureCustomersPage />;
}

"use client";

import dynamic from "next/dynamic";
import { useAuthStore } from "@/store/auth.store";

const FurniturePaymentsPage = dynamic(
    () => import("@/modules/furniture/pages/PaymentsPage"),
);

export default function PaymentsPage() {
    const projectId = useAuthStore((s) => s.projectId);
    if (projectId !== "furniture") return null;
    return <FurniturePaymentsPage />;
}


"use client";

import dynamic from "next/dynamic";
import { useAuthStore } from "@/store/auth.store";

const FurnitureMessageMonitoringPage = dynamic(
    () => import("@/modules/furniture/pages/MessageMonitoringPage"),
);

export default function MessageMonitoringPage() {
    const projectId = useAuthStore((s) => s.projectId);
    if (projectId !== "furniture") return null;
    return <FurnitureMessageMonitoringPage />;
}


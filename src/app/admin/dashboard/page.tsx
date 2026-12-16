"use client";

import dynamic from "next/dynamic";
import { useAuthStore } from "@/store/auth.store";

const TechBlogDashboard = dynamic(
    () => import("@/modules/techblog/dashboard/Dashboard"),
);
const FurnitureDashboard = dynamic(
    () => import("@/modules/furniture/pages/DashboardPage"),
);

export default function DashboardPage() {
    const projectId = useAuthStore((state) => state.projectId);
    return projectId === "furniture"
        ? <FurnitureDashboard />
        : <TechBlogDashboard />;
}

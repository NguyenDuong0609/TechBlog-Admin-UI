"use client";

import dynamic from "next/dynamic";
import { useAuthStore } from "@/store/auth.store";
import type { SkeletonPageProps } from "@/modules/furniture/SkeletonPage";

const TechBlogDashboard = dynamic(
    () => import("@/modules/techblog/dashboard/Dashboard"),
);
const FurnitureDashboard = dynamic<SkeletonPageProps>(
    () => import("@/modules/furniture/SkeletonPage"),
);

export default function DashboardPage() {
    const projectId = useAuthStore((state) => state.projectId);
    return projectId === "furniture"
        ? <FurnitureDashboard title="Dashboard" />
        : <TechBlogDashboard />;
}

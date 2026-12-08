"use client";

import dynamic from "next/dynamic";
import { useAuthStore } from "@/store/auth.store";

const FurnitureCouponsPage = dynamic(
    () => import("@/modules/furniture/pages/CouponsPage"),
);

export default function CouponsPage() {
    const projectId = useAuthStore((s) => s.projectId);
    if (projectId !== "furniture") return null;
    return <FurnitureCouponsPage />;
}


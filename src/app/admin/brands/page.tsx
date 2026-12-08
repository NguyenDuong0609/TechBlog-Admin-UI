"use client";

import dynamic from "next/dynamic";
import { useAuthStore } from "@/store/auth.store";

const FurnitureBrandsPage = dynamic(
    () => import("@/modules/furniture/pages/BrandsPage"),
);

export default function BrandsPage() {
    const projectId = useAuthStore((s) => s.projectId);
    if (projectId !== "furniture") return null;
    return <FurnitureBrandsPage />;
}


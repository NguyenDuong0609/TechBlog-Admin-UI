"use client";

import dynamic from "next/dynamic";
import { useAuthStore } from "@/store/auth.store";

const FurnitureShippingRulesPage = dynamic(
    () => import("@/modules/furniture/pages/ShippingRulesPage"),
);

export default function ShippingRulesPage() {
    const projectId = useAuthStore((s) => s.projectId);
    if (projectId !== "furniture") return null;
    return <FurnitureShippingRulesPage />;
}


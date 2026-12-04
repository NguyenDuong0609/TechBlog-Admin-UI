import dynamic from "next/dynamic";
import type { SkeletonPageProps } from "@/modules/furniture/SkeletonPage";

const FurnitureSkeletonPage = dynamic<SkeletonPageProps>(
    () => import("@/modules/furniture/SkeletonPage"),
);

export default function CustomersPage() {
    return <FurnitureSkeletonPage title="Customers" />;
}

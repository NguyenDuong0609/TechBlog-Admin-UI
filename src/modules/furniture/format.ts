import type { FurnitureOrderStatus, FurniturePaymentStatus } from "./types";

export function formatMoney(value: number | string | null | undefined): string {
    const amount = Number(value ?? 0);
    if (!Number.isFinite(amount)) return "—";
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(amount);
}

export function formatDateTime(value?: unknown): string {
    if (value === null || value === undefined || value === "") return "—";
    if (typeof value !== "string" && typeof value !== "number") return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export function formatReportValue(value: unknown, type?: string): string {
    if (value === null || value === undefined || value === "") return "—";
    if (type === "money") return formatMoney(String(value));
    if (type === "percent") {
        const numeric = Number(value);
        return Number.isFinite(numeric) ? `${(numeric * 100).toFixed(1)}%` : String(value);
    }
    if (type === "date" || type === "datetime") return formatDateTime(String(value));
    if (typeof value === "number") return new Intl.NumberFormat("vi-VN").format(value);
    return String(value);
}

export function orderStatusVariant(status?: FurnitureOrderStatus | string): "success" | "warning" | "info" | "danger" | "default" {
    switch (status) {
        case "DELIVERED":
            return "success";
        case "CONFIRMED":
        case "PROCESSING":
        case "SHIPPING":
            return "info";
        case "PENDING":
            return "warning";
        case "CANCELLED":
        case "REFUNDED":
            return "danger";
        default:
            return "default";
    }
}

export function paymentStatusVariant(status?: FurniturePaymentStatus | string): "success" | "warning" | "info" | "danger" | "default" {
    switch (status) {
        case "PAID":
            return "success";
        case "PENDING":
        case "REVIEW":
            return "warning";
        case "FAILED":
        case "CANCELLED":
        case "VOIDED":
            return "danger";
        case "UNPAID":
        case "REFUNDED":
        default:
            return "default";
    }
}

export function flattenCategories(categories: FurnitureCategoryLike[] = []): FlatCategory[] {
    const result: FlatCategory[] = [];
    const visit = (items: FurnitureCategoryLike[], depth = 0) => {
        items.forEach((item) => {
            result.push({ ...item, depth });
            if (item.children?.length) visit(item.children, depth + 1);
        });
    };
    visit(categories);
    return result;
}

interface FurnitureCategoryLike {
    id: number;
    name: string;
    slug: string;
    description?: string | null;
    image?: string | null;
    parentId?: number | null;
    children?: FurnitureCategoryLike[];
    _count?: { products?: number };
}

export interface FlatCategory extends FurnitureCategoryLike {
    depth: number;
}

export interface FurnitureApiResponse<T> {
    success: boolean;
    statusCode: number;
    message: string;
    data: T;
}

export interface FurniturePaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface FurniturePaginatedResult<T> {
    data: T[];
    meta: FurniturePaginationMeta;
}

export interface FurnitureCategory {
    id: number;
    name: string;
    slug: string;
    description?: string | null;
    image?: string | null;
    parentId?: number | null;
    parent?: FurnitureCategory | null;
    children?: FurnitureCategory[];
    _count?: {
        products?: number;
    };
    createdAt?: string;
    updatedAt?: string;
}

export interface FurnitureBrand {
    id: number;
    name: string;
    slug: string;
    logo?: string | null;
    createdAt?: string;
    updatedAt?: string;
}

export interface FurnitureProductImage {
    id?: number;
    url: string;
    publicId?: string | null;
    alt?: string | null;
    isMain?: boolean;
    sortOrder?: number;
}

export interface FurnitureProductVariant {
    id?: number;
    name: string;
    sku?: string | null;
    price?: number | string | null;
    stock?: number;
    attributes?: Record<string, string> | null;
}

export interface FurnitureProduct {
    id: number;
    name: string;
    slug: string;
    description?: string | null;
    price: number | string;
    salePrice?: number | string | null;
    sellingPrice?: number | string;
    sku?: string | null;
    stock: number;
    isActive: boolean;
    isFeatured: boolean;
    categoryId: number;
    brandId?: number | null;
    category?: Pick<FurnitureCategory, "id" | "name" | "slug"> | null;
    brand?: Pick<FurnitureBrand, "id" | "name" | "slug"> | null;
    images?: FurnitureProductImage[];
    variants?: FurnitureProductVariant[];
    avgRating?: number | string;
    reviewCount?: number;
    createdAt?: string;
    updatedAt?: string;
}

export type FurnitureOrderStatus =
    | "PENDING"
    | "CONFIRMED"
    | "PROCESSING"
    | "SHIPPING"
    | "DELIVERED"
    | "CANCELLED"
    | "REFUNDED";

export type FurniturePaymentStatus =
    | "UNPAID"
    | "PENDING"
    | "PAID"
    | "FAILED"
    | "CANCELLED"
    | "VOIDED"
    | "REVIEW"
    | "REFUNDED";

export interface FurnitureOrderItem {
    id: number;
    productId: number;
    variantId?: number | null;
    quantity: number;
    price: number | string;
    name: string;
}

export interface FurnitureOrder {
    id: number;
    code: string;
    userId?: number | null;
    status: FurnitureOrderStatus;
    totalAmount: number | string;
    shippingFee?: number | string;
    discountAmount?: number | string;
    shippingName: string;
    shippingPhone: string;
    shippingAddress: string;
    shippingCity?: string | null;
    shippingDistrict?: string | null;
    contactEmail?: string | null;
    paymentMethod?: string | null;
    paymentStatus?: FurniturePaymentStatus;
    note?: string | null;
    couponCode?: string | null;
    items?: FurnitureOrderItem[];
    user?: {
        id: number;
        email: string;
        name?: string | null;
    } | null;
    statusHistory?: Array<{
        id: number;
        status: FurnitureOrderStatus;
        note?: string | null;
        createdAt: string;
    }>;
    createdAt: string;
    updatedAt?: string;
    paidAt?: string | null;
}

export interface FurnitureOrderDashboard {
    totalOrders: number;
    totalRevenue: number | string;
    totalProducts: number;
    totalUsers: number;
    recentOrders: FurnitureOrder[];
}

export interface FurnitureUserRole {
    id: number;
    name: string;
    description?: string | null;
}

export interface FurnitureUser {
    id: number;
    email: string;
    name?: string | null;
    phone?: string | null;
    avatar?: string | null;
    isActive?: boolean;
    isTwoFactorEnabled?: boolean;
    createdAt?: string;
    updatedAt?: string;
    roles?: FurnitureUserRole[];
    _count?: {
        orders?: number;
        reviews?: number;
    };
}

export interface FurnitureReportColumn {
    key: string;
    header: string;
    type: "text" | "int" | "money" | "percent" | "date" | "datetime";
    width?: number;
    total?: "sum";
    pii?: boolean;
}

export interface FurnitureReportFilterOption {
    id?: number | string;
    name?: string;
    title?: string;
    value?: string | number;
    label?: string;
}

export interface FurnitureReportDefinition {
    id: string;
    group: string;
    title: string;
    description?: string;
    filters?: string[];
    sortable?: string[];
    defaultSort?: string;
    defaultDir?: "asc" | "desc";
    detail?: boolean;
    searchable?: boolean;
    columns: FurnitureReportColumn[];
    advanced?: unknown[];
}

export interface FurnitureReportCatalog {
    canPii: boolean;
    reports: FurnitureReportDefinition[];
    lookups?: {
        categories?: Array<{ id: number; name: string }>;
        brands?: Array<{ id: number; name: string }>;
        paymentMethods?: string[];
        statuses?: string[];
    };
}

export interface FurnitureReportResult {
    columns: FurnitureReportColumn[];
    rows: Array<Record<string, unknown>>;
    total?: number;
    sums?: Record<string, number>;
    page?: number;
    limit?: number;
    nextCursor?: string | null;
}

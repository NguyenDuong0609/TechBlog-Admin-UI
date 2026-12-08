import http from "@/lib/api/http";
import type {
    FurnitureApiResponse,
    FurnitureBrand,
    FurnitureCategory,
    FurnitureOrder,
    FurnitureOrderDashboard,
    FurnitureOrderStatus,
    FurniturePaginatedResult,
    FurnitureProduct,
    FurnitureReportCatalog,
    FurnitureReportResult,
    FurnitureUser,
} from "./types";

export interface ProductQueryParams {
    page?: number;
    limit?: number;
    search?: string;
    categoryId?: number;
    brandId?: number;
    isFeatured?: boolean;
    isActive?: boolean;
    minPrice?: number;
    maxPrice?: number;
    sortBy?: "price_asc" | "price_desc" | "newest" | "name";
}

export interface OrderQueryParams {
    page?: number;
    limit?: number;
    status?: FurnitureOrderStatus;
    search?: string;
    from?: string;
    to?: string;
}

export interface CustomerQueryParams {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
}

export interface ReportQueryParams {
    from: string;
    to: string;
    basis?: "PAID" | "ORDER";
    groupBy?: "day" | "week" | "month" | "quarter" | "year";
    categoryId?: number;
    brandId?: number;
    paymentMethod?: string;
    city?: string;
    status?: FurnitureOrderStatus;
    metric?: "quantity" | "revenue";
    dimension?: "category" | "brand";
    maxUnits?: number;
    q?: string;
    adv?: string;
    sortBy?: string;
    sortDir?: "asc" | "desc";
    page?: number;
    limit?: number;
    cursor?: string;
}

export interface ProductPayload {
    name: string;
    slug: string;
    description?: string;
    price: number;
    salePrice?: number | null;
    sku?: string | null;
    stock: number;
    isActive: boolean;
    isFeatured: boolean;
    categoryId: number;
    brandId?: number | null;
    images?: Array<{
        url: string;
        publicId?: string;
        alt?: string;
        isMain?: boolean;
        sortOrder?: number;
    }>;
    variants?: Array<{
        name: string;
        sku?: string;
        price?: number;
        stock?: number;
        attributes?: Record<string, string>;
    }>;
}

export type ProductUpdatePayload = Partial<Omit<ProductPayload, "images" | "variants">>;

export interface CategoryPayload {
    name: string;
    slug: string;
    description?: string;
    image?: string | null;
    parentId?: number | null;
}

export type CategoryUpdatePayload = Partial<CategoryPayload>;

export interface CustomerUpdatePayload {
    name?: string;
    phone?: string | null;
    avatar?: string | null;
    roleIds?: number[];
}

export interface FurnitureProfile {
    id: number;
    email: string;
    name?: string | null;
    phone?: string | null;
    avatar?: string | null;
    isTwoFactorEnabled?: boolean;
    createdAt?: string;
    updatedAt?: string;
    roles?: Array<{ id: number; name: string }>;
}

const productsApi = {
    list: async (params?: ProductQueryParams): Promise<FurnitureApiResponse<FurniturePaginatedResult<FurnitureProduct>>> => {
        return http.get("/admin/products", { params });
    },
    get: async (id: number | string): Promise<FurnitureApiResponse<FurnitureProduct>> => {
        return http.get(`/admin/products/${id}`);
    },
    create: async (data: ProductPayload): Promise<FurnitureApiResponse<FurnitureProduct>> => {
        return http.post("/admin/products", data);
    },
    update: async (id: number | string, data: ProductUpdatePayload): Promise<FurnitureApiResponse<FurnitureProduct>> => {
        return http.patch(`/admin/products/${id}`, data);
    },
    remove: async (id: number | string): Promise<FurnitureApiResponse<{ message?: string }>> => {
        return http.delete(`/admin/products/${id}`);
    },
    reviews: async (productId: number | string): Promise<FurnitureApiResponse<{ items?: unknown[]; data?: unknown[] } | unknown[]>> => {
        return http.get(`/reviews/product/${productId}`);
    },
    related: async (productId: number | string): Promise<FurnitureApiResponse<FurnitureProduct[]>> => {
        return http.get(`/products/${productId}/related`);
    },
};

const catalogApi = {
    categories: async (): Promise<FurnitureApiResponse<FurnitureCategory[]>> => {
        return http.get("/admin/categories");
    },
    brands: async (): Promise<FurnitureApiResponse<FurnitureBrand[]>> => {
        return http.get("/admin/brands");
    },
};

const categoriesApi = {
    list: async (): Promise<FurnitureApiResponse<FurnitureCategory[]>> => {
        return http.get("/admin/categories");
    },
    create: async (data: CategoryPayload): Promise<FurnitureApiResponse<FurnitureCategory>> => {
        return http.post("/admin/categories", data);
    },
    update: async (id: number | string, data: CategoryUpdatePayload): Promise<FurnitureApiResponse<FurnitureCategory>> => {
        return http.patch(`/admin/categories/${id}`, data);
    },
    remove: async (id: number | string): Promise<FurnitureApiResponse<{ message?: string }>> => {
        return http.delete(`/admin/categories/${id}`);
    },
};

const ordersApi = {
    dashboard: async (): Promise<FurnitureApiResponse<FurnitureOrderDashboard>> => {
        return http.get("/admin/orders/dashboard");
    },
    list: async (params?: OrderQueryParams): Promise<FurnitureApiResponse<FurniturePaginatedResult<FurnitureOrder>>> => {
        return http.get("/admin/orders", { params });
    },
    get: async (id: number | string): Promise<FurnitureApiResponse<FurnitureOrder>> => {
        return http.get(`/admin/orders/${id}`);
    },
    updateStatus: async (
        id: number | string,
        data: { status: FurnitureOrderStatus; note?: string },
    ): Promise<FurnitureApiResponse<FurnitureOrder>> => {
        return http.patch(`/admin/orders/${id}/status`, data);
    },
    exportCsv: async (params?: OrderQueryParams): Promise<string> => {
        return http.get("/admin/orders/export", { params }) as unknown as Promise<string>;
    },
    revenueReport: async (params?: { from?: string; to?: string; groupBy?: string }): Promise<FurnitureApiResponse<unknown>> => {
        return http.get("/admin/orders/reports/revenue", { params });
    },
    topProductsReport: async (params?: { limit?: number; from?: string; to?: string }): Promise<FurnitureApiResponse<unknown>> => {
        return http.get("/admin/orders/reports/top-products", { params });
    },
    returnRequests: async (params?: { page?: number; limit?: number; status?: string }): Promise<FurnitureApiResponse<unknown>> => {
        return http.get("/admin/orders/return-requests", { params });
    },
    updateReturnRequest: async (id: number | string, data: { status: string; adminNote?: string }): Promise<FurnitureApiResponse<unknown>> => {
        return http.patch(`/admin/orders/return-requests/${id}`, data);
    },
    confirmCod: async (orderId: number): Promise<FurnitureApiResponse<unknown>> => {
        return http.post("/admin/payments/cod/confirm", { orderId });
    },
};

const customersApi = {
    list: async (params?: CustomerQueryParams): Promise<FurnitureApiResponse<FurniturePaginatedResult<FurnitureUser>>> => {
        return http.get("/admin/users", { params });
    },
    get: async (id: number | string): Promise<FurnitureApiResponse<FurnitureUser>> => {
        return http.get(`/admin/users/${id}`);
    },
    update: async (id: number | string, data: CustomerUpdatePayload): Promise<FurnitureApiResponse<FurnitureUser>> => {
        return http.patch(`/admin/users/${id}`, data);
    },
    ban: async (id: number | string): Promise<FurnitureApiResponse<{ message?: string }>> => {
        return http.patch(`/admin/users/${id}/ban`);
    },
    unban: async (id: number | string): Promise<FurnitureApiResponse<{ message?: string }>> => {
        return http.patch(`/admin/users/${id}/unban`);
    },
    remove: async (id: number | string): Promise<FurnitureApiResponse<{ message?: string }>> => {
        return http.delete(`/admin/users/${id}`);
    },
};

const reportsApi = {
    catalog: async (): Promise<FurnitureApiResponse<FurnitureReportCatalog>> => {
        return http.get("/admin/reports");
    },
    list: async (reportId: string, params?: Partial<ReportQueryParams>): Promise<FurnitureApiResponse<FurnitureReportResult>> => {
        return http.get(`/admin/reports/${reportId}`, { params });
    },
    exportReport: async (
        reportId: string,
        payload: { format: "csv" | "xlsx"; [key: string]: unknown },
    ): Promise<FurnitureApiResponse<{ mode?: string; exportId?: string }>> => {
        return http.post(`/admin/reports/${reportId}/export`, payload);
    },
    exportsHistory: async (): Promise<FurnitureApiResponse<Array<{
        id: string;
        reportId: string;
        format: string;
        status: string;
        rowCount?: number | null;
        error?: string | null;
        createdAt: string;
    }>>> => {
        return http.get("/admin/reports/exports");
    },
    exportStatus: async (exportId: string): Promise<FurnitureApiResponse<unknown>> => {
        return http.get(`/admin/reports/exports/${exportId}`);
    },
    createDownloadLink: async (exportId: string): Promise<FurnitureApiResponse<{ url: string }>> => {
        return http.post(`/admin/reports/exports/${exportId}/link`);
    },
};

const profileApi = {
    get: async (): Promise<FurnitureApiResponse<FurnitureProfile>> => {
        return http.get("/proxy/auth/profile");
    },
    update: async (data: { name?: string; phone?: string | null; avatar?: string | null }): Promise<FurnitureApiResponse<{ message?: string; user?: FurnitureProfile }>> => {
        return http.patch("/proxy/auth/profile", data);
    },
    changePassword: async (data: { currentPassword: string; newPassword: string }): Promise<FurnitureApiResponse<{ message?: string }>> => {
        return http.post("/proxy/auth/change-password", data);
    },
    generate2FA: async (): Promise<FurnitureApiResponse<{ secret: string; qrCodeDataUrl?: string; otpauthUrl?: string }>> => {
        return http.post("/proxy/auth/2fa/generate");
    },
    enable2FA: async (token: string): Promise<FurnitureApiResponse<{ message?: string }>> => {
        return http.post("/proxy/auth/2fa/enable", { token });
    },
    disable2FA: async (token: string): Promise<FurnitureApiResponse<{ message?: string }>> => {
        return http.post("/proxy/auth/2fa/disable", { token });
    },
    sendVerifyEmail: async (): Promise<FurnitureApiResponse<{ message?: string }>> => {
        return http.post("/proxy/auth/send-verify-email");
    },
    logoutAll: async (): Promise<FurnitureApiResponse<{ message?: string }>> => {
        return http.post("/proxy/auth/logout-all");
    },
};

const addressesApi = {
    list: async (): Promise<FurnitureApiResponse<Array<{
        id: number;
        name: string;
        phone: string;
        address: string;
        city?: string | null;
        district?: string | null;
        ward?: string | null;
        isDefault: boolean;
    }>>> => http.get("/addresses"),
    create: async (data: {
        name: string;
        phone: string;
        address: string;
        city?: string;
        district?: string;
        ward?: string;
        isDefault?: boolean;
    }): Promise<FurnitureApiResponse<unknown>> => http.post("/addresses", data),
    update: async (id: number, data: Record<string, unknown>): Promise<FurnitureApiResponse<unknown>> =>
        http.patch(`/addresses/${id}`, data),
    remove: async (id: number): Promise<FurnitureApiResponse<unknown>> =>
        http.delete(`/addresses/${id}`),
    setDefault: async (id: number): Promise<FurnitureApiResponse<unknown>> =>
        http.patch(`/addresses/${id}/default`),
};

const brandsApi = {
    list: async (): Promise<FurnitureApiResponse<FurnitureBrand[]>> => http.get("/admin/brands"),
    create: async (data: { name: string; slug: string; logo?: string | null }): Promise<FurnitureApiResponse<FurnitureBrand>> =>
        http.post("/admin/brands", data),
    update: async (id: number, data: { name?: string; slug?: string; logo?: string | null }): Promise<FurnitureApiResponse<FurnitureBrand>> =>
        http.patch(`/admin/brands/${id}`, data),
    remove: async (id: number): Promise<FurnitureApiResponse<unknown>> =>
        http.delete(`/admin/brands/${id}`),
};

const couponsApi = {
    list: async (): Promise<FurnitureApiResponse<unknown[] | { data: unknown[]; meta?: unknown }>> =>
        http.get("/admin/coupons"),
    create: async (data: Record<string, unknown>): Promise<FurnitureApiResponse<unknown>> =>
        http.post("/admin/coupons", data),
    update: async (id: number, data: Record<string, unknown>): Promise<FurnitureApiResponse<unknown>> =>
        http.patch(`/admin/coupons/${id}`, data),
    remove: async (id: number): Promise<FurnitureApiResponse<unknown>> =>
        http.delete(`/admin/coupons/${id}`),
    validate: async (data: { code: string; orderAmount?: number }): Promise<FurnitureApiResponse<unknown>> =>
        http.post("/coupons/validate", data),
};

const shippingRulesApi = {
    list: async (): Promise<FurnitureApiResponse<unknown[]>> =>
        http.get("/admin/shipping-rules"),
    create: async (data: Record<string, unknown>): Promise<FurnitureApiResponse<unknown>> =>
        http.post("/admin/shipping-rules", data),
    update: async (id: number, data: Record<string, unknown>): Promise<FurnitureApiResponse<unknown>> =>
        http.patch(`/admin/shipping-rules/${id}`, data),
    remove: async (id: number): Promise<FurnitureApiResponse<unknown>> =>
        http.delete(`/admin/shipping-rules/${id}`),
    calculate: async (data: { city: string; orderAmount: number }): Promise<FurnitureApiResponse<unknown>> =>
        http.post("/shipping/calculate", data),
};

const paymentsApi = {
    list: async (params?: { page?: number; limit?: number; status?: string }): Promise<FurnitureApiResponse<unknown>> =>
        http.get("/admin/payments", { params }),
    unmatched: async (params?: { page?: number; limit?: number }): Promise<FurnitureApiResponse<unknown>> =>
        http.get("/admin/payments/unmatched", { params }),
    get: async (id: number | string): Promise<FurnitureApiResponse<unknown>> =>
        http.get(`/admin/payments/${id}`),
    accept: async (id: number | string): Promise<FurnitureApiResponse<unknown>> =>
        http.post(`/admin/payments/${id}/accept`),
    refunded: async (id: number | string): Promise<FurnitureApiResponse<unknown>> =>
        http.post(`/admin/payments/${id}/refunded`),
    confirmCod: async (orderId: number): Promise<FurnitureApiResponse<unknown>> =>
        http.post("/admin/payments/cod/confirm", { orderId }),
};

const chatApi = {
    conversations: async (): Promise<FurnitureApiResponse<unknown>> =>
        http.get("/admin/chat/conversations"),
    messages: async (id: number | string, page = 1, limit = 50): Promise<FurnitureApiResponse<unknown>> =>
        http.get(`/admin/chat/conversations/${id}/messages`, { params: { page, limit } }),
    sendMessage: async (data: { conversationId: number | string; content: string }): Promise<FurnitureApiResponse<unknown>> =>
        http.post("/chat/messages", data),
    markRead: async (id: number | string): Promise<FurnitureApiResponse<unknown>> =>
        http.post(`/chat/conversations/${id}/read`),
};

const messageMonitoringApi = {
    dashboard: async (): Promise<FurnitureApiResponse<unknown>> =>
        http.get("/admin/message-monitoring/dashboard"),
    summary: async (): Promise<FurnitureApiResponse<unknown>> =>
        http.get("/admin/message-monitoring/summary"),
    flows: async (): Promise<FurnitureApiResponse<unknown>> =>
        http.get("/admin/message-monitoring/flows"),
    messages: async (params?: Record<string, unknown>): Promise<FurnitureApiResponse<unknown>> =>
        http.get("/admin/message-monitoring/messages", { params }),
    messageDetail: async (messageId: string): Promise<FurnitureApiResponse<unknown>> =>
        http.get(`/admin/message-monitoring/messages/${encodeURIComponent(messageId)}`),
};

const notificationsApi = {
    list: async (): Promise<FurnitureApiResponse<unknown>> =>
        http.get("/notifications"),
    markRead: async (id: number | string): Promise<FurnitureApiResponse<unknown>> =>
        http.patch(`/notifications/${id}/read`),
    markAllRead: async (): Promise<FurnitureApiResponse<unknown>> =>
        http.patch("/notifications/read-all"),
};

const mediaApi = {
    upload: async (file: File, folder: "products" | "avatars" = "products"): Promise<FurnitureApiResponse<{ url: string; publicId: string }>> => {
        const formData = new FormData();
        formData.append("file", file);
        return http.post(`/proxy/media/upload?folder=${folder}`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
    },
};

export const furnitureApi = {
    products: productsApi,
    catalog: catalogApi,
    categories: categoriesApi,
    orders: ordersApi,
    customers: customersApi,
    reports: reportsApi,
    profile: profileApi,
    addresses: addressesApi,
    brands: brandsApi,
    coupons: couponsApi,
    shippingRules: shippingRulesApi,
    payments: paymentsApi,
    chat: chatApi,
    messageMonitoring: messageMonitoringApi,
    notifications: notificationsApi,
    media: mediaApi,
};

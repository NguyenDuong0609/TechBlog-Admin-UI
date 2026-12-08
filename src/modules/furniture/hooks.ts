import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { projectQueryKey } from "@/lib/query-keys";
import { toast } from "@/lib/toast";
import { furnitureApi } from "./api";
import type {
    CategoryPayload,
    CategoryUpdatePayload,
    CustomerQueryParams,
    CustomerUpdatePayload,
    OrderQueryParams,
    ProductPayload,
    ProductQueryParams,
    ProductUpdatePayload,
    ReportQueryParams,
} from "./api";
import type {
    FurnitureCategory,
    FurnitureOrder,
    FurnitureOrderStatus,
    FurniturePaginatedResult,
    FurnitureProduct,
    FurnitureReportCatalog,
    FurnitureReportResult,
    FurnitureUser,
} from "./types";

const getErrorMessage = (error: unknown, fallback: string) =>
    error instanceof Error ? error.message : fallback;

export function useFurnitureProducts(params?: ProductQueryParams) {
    return useQuery<FurniturePaginatedResult<FurnitureProduct>>({
        queryKey: projectQueryKey(["furniture", "products", params]),
        queryFn: async () => {
            const response = await furnitureApi.products.list(params);
            return response.data ?? { data: [], meta: { page: 1, limit: 0, total: 0, totalPages: 0 } };
        },
        placeholderData: keepPreviousData,
    });
}

export function useFurnitureProduct(id: number | string | null) {
    return useQuery<FurnitureProduct>({
        queryKey: projectQueryKey(["furniture", "products", "detail", id]),
        queryFn: async () => {
            const response = await furnitureApi.products.get(id as number | string);
            return response.data;
        },
        enabled: id !== null && id !== "",
    });
}

export function useFurnitureCategories() {
    return useQuery<FurnitureCategory[]>({
        queryKey: projectQueryKey(["furniture", "categories"]),
        queryFn: async () => {
            const response = await furnitureApi.categories.list();
            return response.data ?? [];
        },
    });
}

export function useFurnitureBrands() {
    return useQuery({
        queryKey: projectQueryKey(["furniture", "brands"]),
        queryFn: async () => {
            const response = await furnitureApi.catalog.brands();
            return response.data ?? [];
        },
    });
}

export function useCreateFurnitureProduct() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (data: ProductPayload) => {
            const response = await furnitureApi.products.create(data);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "products"]) });
            toast.success("Product created");
        },
        onError: (error) => toast.error(getErrorMessage(error, "Failed to create product")),
    });
}

export function useUpdateFurnitureProduct() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, data }: { id: number | string; data: ProductUpdatePayload }) => {
            const response = await furnitureApi.products.update(id, data);
            return response.data;
        },
        onSuccess: (product) => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "products"]) });
            if (product?.id) {
                queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "products", "detail", product.id]) });
            }
            toast.success("Product updated");
        },
        onError: (error) => toast.error(getErrorMessage(error, "Failed to update product")),
    });
}

export function useDeleteFurnitureProduct() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: number | string) => {
            await furnitureApi.products.remove(id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "products"]) });
            toast.success("Product deleted");
        },
        onError: (error) => toast.error(getErrorMessage(error, "Failed to delete product")),
    });
}

export function useCreateFurnitureCategory() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (data: CategoryPayload) => {
            const response = await furnitureApi.categories.create(data);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "categories"]) });
            toast.success("Category created");
        },
        onError: (error) => toast.error(getErrorMessage(error, "Failed to create category")),
    });
}

export function useUpdateFurnitureCategory() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, data }: { id: number | string; data: CategoryUpdatePayload }) => {
            const response = await furnitureApi.categories.update(id, data);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "categories"]) });
            toast.success("Category updated");
        },
        onError: (error) => toast.error(getErrorMessage(error, "Failed to update category")),
    });
}

export function useDeleteFurnitureCategory() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: number | string) => {
            await furnitureApi.categories.remove(id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "categories"]) });
            toast.success("Category deleted");
        },
        onError: (error) => toast.error(getErrorMessage(error, "Failed to delete category")),
    });
}

export function useFurnitureOrderDashboard() {
    return useQuery({
        queryKey: projectQueryKey(["furniture", "orders", "dashboard"]),
        queryFn: async () => {
            const response = await furnitureApi.orders.dashboard();
            return response.data;
        },
    });
}

export function useFurnitureOrders(params?: OrderQueryParams) {
    return useQuery<FurniturePaginatedResult<FurnitureOrder>>({
        queryKey: projectQueryKey(["furniture", "orders", params]),
        queryFn: async () => {
            const response = await furnitureApi.orders.list(params);
            return response.data ?? { data: [], meta: { page: 1, limit: 0, total: 0, totalPages: 0 } };
        },
        placeholderData: keepPreviousData,
    });
}

export function useUpdateFurnitureOrderStatus() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({
            id,
            status,
            note,
        }: {
            id: number | string;
            status: FurnitureOrderStatus;
            note?: string;
        }) => {
            const response = await furnitureApi.orders.updateStatus(id, { status, note });
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "orders"]) });
            toast.success("Order status updated");
        },
        onError: (error) => toast.error(getErrorMessage(error, "Failed to update order")),
    });
}

export function useFurnitureCustomers(params?: CustomerQueryParams) {
    return useQuery<FurniturePaginatedResult<FurnitureUser>>({
        queryKey: projectQueryKey(["furniture", "customers", params]),
        queryFn: async () => {
            const response = await furnitureApi.customers.list(params);
            return response.data ?? { data: [], meta: { page: 1, limit: 0, total: 0, totalPages: 0 } };
        },
        placeholderData: keepPreviousData,
    });
}

export function useUpdateFurnitureCustomer() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, data }: { id: number | string; data: CustomerUpdatePayload }) => {
            const response = await furnitureApi.customers.update(id, data);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "customers"]) });
            toast.success("Customer updated");
        },
        onError: (error) => toast.error(getErrorMessage(error, "Failed to update customer")),
    });
}

export function useBanFurnitureCustomer() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, banned }: { id: number | string; banned: boolean }) => {
            const response = banned
                ? await furnitureApi.customers.ban(id)
                : await furnitureApi.customers.unban(id);
            return response.data;
        },
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "customers"]) });
            toast.success(variables.banned ? "Customer disabled" : "Customer enabled");
        },
        onError: (error) => toast.error(getErrorMessage(error, "Failed to update customer status")),
    });
}

export function useDeleteFurnitureCustomer() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: number | string) => {
            await furnitureApi.customers.remove(id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "customers"]) });
            toast.success("Customer deleted");
        },
        onError: (error) => toast.error(getErrorMessage(error, "Failed to delete customer")),
    });
}

export function useFurnitureReportCatalog() {
    return useQuery<FurnitureReportCatalog>({
        queryKey: projectQueryKey(["furniture", "reports", "catalog"]),
        queryFn: async () => {
            const response = await furnitureApi.reports.catalog();
            return response.data;
        },
    });
}

export function useFurnitureReport(reportId: string | null, params?: Partial<ReportQueryParams>) {
    return useQuery<FurnitureReportResult>({
        queryKey: projectQueryKey(["furniture", "reports", "data", reportId, params]),
        queryFn: async () => {
            const response = await furnitureApi.reports.list(reportId as string, params);
            return response.data;
        },
        enabled: Boolean(reportId),
        placeholderData: keepPreviousData,
    });
}

export function useFurnitureProfile() {
    return useQuery({
        queryKey: projectQueryKey(["furniture", "profile"]),
        queryFn: async () => {
            const response = await furnitureApi.profile.get();
            return response.data;
        },
    });
}

export function useUpdateFurnitureProfile() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (data: { name?: string; phone?: string | null; avatar?: string | null }) => {
            const response = await furnitureApi.profile.update(data);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "profile"]) });
            toast.success("Profile updated");
        },
        onError: (error) => toast.error(getErrorMessage(error, "Failed to update profile")),
    });
}

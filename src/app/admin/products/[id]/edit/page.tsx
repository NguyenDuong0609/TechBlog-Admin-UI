"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui";
import { useFurnitureProduct } from "@/modules/furniture/hooks";
import { ProductEditorForm } from "@/modules/furniture/components/ProductEditorForm";

export default function EditFurnitureProductPage() {
    const params = useParams();
    const productId = params.id as string;
    const { data: product, isLoading, error } = useFurnitureProduct(productId);

    if (isLoading) {
        return (
            <PageWrapper>
                <div className="flex bg-white h-96 items-center justify-center rounded-xl shadow-sm border border-slate-100">
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 className="w-8 h-8 text-[#3525CD] animate-spin" />
                        <p className="text-sm text-slate-500 font-medium">Loading product...</p>
                    </div>
                </div>
            </PageWrapper>
        );
    }

    if (error || !product) {
        return (
            <PageWrapper className="space-y-4">
                <div className="p-6 bg-red-50 text-red-600 rounded-xl border border-red-100">
                    Error loading product: {error instanceof Error ? error.message : "Product not found"}
                </div>
                <Link href="/admin/products">
                    <Button variant="outline" icon={ArrowLeft}>
                        Back to Products
                    </Button>
                </Link>
            </PageWrapper>
        );
    }

    return <ProductEditorForm key={product.id} product={product} />;
}


"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { useAuthStore } from "@/store/auth.store";

function ProjectQueryProvider({ children }: { children: React.ReactNode }) {
    const [queryClient] = useState(() => new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: 60 * 1000,
                refetchOnWindowFocus: false,
            },
        },
    }));

    return (
        <QueryClientProvider client={queryClient}>
            {children}
        </QueryClientProvider>
    );
}

export default function QueryProvider({ children }: { children: React.ReactNode }) {
    const projectId = useAuthStore((state) => state.projectId);
    return (
        <ProjectQueryProvider key={projectId ?? "anonymous"}>
            {children}
        </ProjectQueryProvider>
    );
}

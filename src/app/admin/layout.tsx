import { cn } from "@/lib/utils";
import { Sidebar, Navbar, Footer } from "@/components/layout";
import { SidebarProvider } from "@/hooks/useSidebar";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";

interface AdminLayoutProps {
    children: React.ReactNode;
}

/**
 * Admin layout component
 * Wraps pages with AuthGuard, sidebar, navbar, and footer
 */
export default async function AdminLayout({ children }: AdminLayoutProps) {
    const session = await getSession();
    if (!session) redirect("/auth/sign-in");

    return (
        <AuthGuard projectId={session.projectId}>
            <SidebarProvider>
                <div className="flex min-h-screen bg-gradient-to-br from-slate-100 via-slate-100 to-slate-200/70 text-slate-900">
                    <Sidebar />
                    <div className="flex-1 flex flex-col min-w-0">
                        <Navbar />
                        <main className={cn("flex-1 p-4 lg:p-6", "overflow-x-hidden")}>
                            {children}
                        </main>
                        <Footer />
                    </div>
                </div>
            </SidebarProvider>
        </AuthGuard>
    );
}

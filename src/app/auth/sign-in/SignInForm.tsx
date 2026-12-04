"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardBody, CardHeader, CardFooter, Button, Input } from "@/components/ui";
import { Mail, Lock, AlertCircle, ShieldCheck } from "lucide-react";
import { authApi } from "@/lib/api/auth.api";
import { projectSessionApi } from "@/lib/api/project-session.api";
import { useAuthStore } from "@/store/auth.store";
import type { ProjectId } from "@/modules/project-modules";
import { useQueryClient } from "@tanstack/react-query";

interface SignInFormProps {
    projects: Array<{ id: ProjectId; name: string; home: string }>;
}

export default function SignInForm({ projects }: SignInFormProps) {
    const router = useRouter();
    const { setAuth } = useAuthStore();
    const queryClient = useQueryClient();
    const [projectId, setProjectId] = useState<ProjectId>(projects[0]?.id ?? "techblog");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [requires2FA, setRequires2FA] = useState(false);
    const [formData, setFormData] = useState({
        email: "",
        password: "",
        twoFactorCode: "",
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        if (error) setError(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        try {
            const selectedProject = await projectSessionApi.select(projectId);
            const result = await authApi.signIn({
                projectId,
                email: formData.email,
                password: formData.password,
                ...(requires2FA ? { twoFactorCode: formData.twoFactorCode } : {}),
            });

            if (result.data?.requiresTwoFactor) {
                setRequires2FA(true);
                return;
            }
            if (!result.data?.ok) {
                throw new Error("Project API returned an invalid login response");
            }

            const me = await authApi.getMe();
            const projectSession = await projectSessionApi.current();
            if (
                !projectSession ||
                projectSession.projectId !== projectId ||
                projectSession.modules.length === 0
            ) {
                throw new Error("The selected project has no available modules");
            }
            if (useAuthStore.getState().projectId !== projectId) queryClient.clear();
            setAuth(
                me.data,
                projectId,
                projectSession.modules,
                projectSession.home,
            );
            router.push(projectSession.home ?? selectedProject.home ?? "/admin/dashboard");
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Failed to sign in");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Card className="border border-slate-200/60 shadow-sm">
            <CardHeader
                title="Sign in"
                subtitle="Choose a site, then sign in to its admin workspace"
                className="text-center pb-6"
            />
            <CardBody className="px-6 sm:px-8 pb-8">
                <form onSubmit={handleSubmit} className="space-y-5">
                    {error && (
                        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                            <AlertCircle size={16} className="shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <label className="flex flex-col gap-2 text-sm font-semibold text-slate-800">
                        Site
                        <select
                            aria-label="Select site"
                            value={projectId}
                            onChange={(event) => {
                                const project = projects.find(({ id }) => id === event.target.value);
                                if (project) setProjectId(project.id);
                                setRequires2FA(false);
                                setError(null);
                            }}
                            className="w-full rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        >
                            {projects.map((project) => (
                                <option key={project.id} value={project.id}>
                                    {project.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <Input
                        label="Email address"
                        name="email"
                        type="email"
                        placeholder="admin@example.com"
                        value={formData.email}
                        onChange={handleChange}
                        leftIcon={Mail}
                        fullWidth
                        required
                    />
                    <div className="space-y-2">
                        <div className="flex justify-between items-end">
                            <label className="text-xs font-bold text-slate-700">Password</label>
                            <Link
                                href="/auth/reset-password"
                                className="text-xs font-bold text-blue-600 hover:text-blue-500 transition-colors"
                            >
                                Forgot password?
                            </Link>
                        </div>
                        <Input
                            name="password"
                            type="password"
                            placeholder="••••••••"
                            value={formData.password}
                            onChange={handleChange}
                            leftIcon={Lock}
                            fullWidth
                            required
                        />
                    </div>

                    {requires2FA && (
                        <Input
                            label="Two-Factor Code"
                            name="twoFactorCode"
                            type="text"
                            placeholder="123456"
                            value={formData.twoFactorCode}
                            onChange={handleChange}
                            leftIcon={ShieldCheck}
                            fullWidth
                            required
                        />
                    )}

                    <Button type="submit" fullWidth isLoading={isLoading} className="mt-2 h-11 text-sm font-bold shadow-sm bg-blue-600 hover:bg-blue-700">
                        Sign in
                    </Button>
                </form>
            </CardBody>
            <CardFooter className="text-center justify-center border-t border-slate-100/60 py-6 px-8">
                <p className="text-xs font-medium text-slate-500">
                    Don’t have an account?{" "}
                    <Link href="/auth/sign-up" className="font-bold text-blue-600 hover:text-blue-500 transition-colors">
                        Create one
                    </Link>
                </p>
            </CardFooter>
        </Card>
    );
}

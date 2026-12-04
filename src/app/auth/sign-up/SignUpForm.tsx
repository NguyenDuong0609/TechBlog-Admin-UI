"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardBody, CardHeader, CardFooter, Button, Input } from "@/components/ui";
import { User, Mail, Lock, AlertCircle } from "lucide-react";
import { authApi } from "@/lib/api/auth.api";
import { projectSessionApi } from "@/lib/api/project-session.api";
import { useAuthStore } from "@/store/auth.store";
import type { ProjectId } from "@/modules/project-modules";
import { useQueryClient } from "@tanstack/react-query";

interface SignUpFormProps {
    projects: Array<{ id: ProjectId; name: string }>;
}

export default function SignUpForm({ projects }: SignUpFormProps) {
    const router = useRouter();
    const { setAuth } = useAuthStore();
    const queryClient = useQueryClient();
    const [projectId, setProjectId] = useState<ProjectId>(projects[0]?.id ?? "techblog");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        first_name: "",
        last_name: "",
        email: "",
        password: "",
        agreeTerms: false,
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
        if (error) setError(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        try {
            const projectSession = await projectSessionApi.select(projectId);
            const result = await authApi.signUp({
                projectId,
                first_name: formData.first_name,
                last_name: formData.last_name,
                email: formData.email,
                password: formData.password,
            });
            if (!result.data?.ok) {
                throw new Error("Project API returned an invalid sign-up response");
            }
            const me = await authApi.getMe();
            if (useAuthStore.getState().projectId !== projectId) queryClient.clear();
            setAuth(me.data, projectId, projectSession.modules, projectSession.home);
            router.push(projectSession.home ?? "/admin/dashboard");
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Failed to create account");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Card className="border border-slate-200/60 shadow-sm">
            <CardHeader
                title="Create account"
                subtitle={`Create an account for ${projects.find((project) => project.id === projectId)?.name ?? "your project"}`}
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
                    <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
                        Project
                        <select
                            value={projectId}
                            onChange={(event) => {
                                const project = projects.find(({ id }) => id === event.target.value);
                                if (project) setProjectId(project.id);
                            }}
                            className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        >
                            {projects.map((project) => (
                                <option key={project.id} value={project.id}>
                                    {project.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <div className="grid grid-cols-2 gap-3">
                        <Input
                            label="First name"
                            name="first_name"
                            placeholder="John"
                            value={formData.first_name}
                            onChange={handleChange}
                            leftIcon={User}
                            fullWidth
                            required
                        />
                        <Input
                            label="Last name"
                            name="last_name"
                            placeholder="Doe"
                            value={formData.last_name}
                            onChange={handleChange}
                            fullWidth
                            required
                        />
                    </div>
                    <Input
                        label="Email address"
                        name="email"
                        type="email"
                        placeholder="developer@example.com"
                        value={formData.email}
                        onChange={handleChange}
                        leftIcon={Mail}
                        fullWidth
                        required
                    />
                    <Input
                        label="Password"
                        name="password"
                        type="password"
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={handleChange}
                        leftIcon={Lock}
                        fullWidth
                        required
                        helperText="(Min 8 chars, upper, lower, number & symbol)"
                    />

                    <div className="flex items-start gap-3 mt-4">
                        <input
                            type="checkbox"
                            id="agreeTerms"
                            name="agreeTerms"
                            checked={formData.agreeTerms}
                            onChange={handleChange}
                            className="mt-1 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500/20"
                            required
                        />
                        <label htmlFor="agreeTerms" className="text-xs text-slate-500 leading-normal cursor-pointer">
                            I agree to the{" "}
                            <Link href="#" className="font-bold text-blue-600 hover:text-blue-500 transition-colors">
                                Terms & Usage Policy
                            </Link>
                        </label>
                    </div>

                    <Button type="submit" fullWidth isLoading={isLoading} className="mt-2 h-11 text-sm font-bold shadow-sm bg-blue-600 hover:bg-blue-700">
                        Create account
                    </Button>
                </form>
            </CardBody>
            <CardFooter className="text-center justify-center border-t border-slate-100/60 py-6 px-8">
                <p className="text-xs font-medium text-slate-500">
                    Already have an account?{" "}
                    <Link href="/auth/sign-in" className="font-bold text-blue-600 hover:text-blue-500 transition-colors">
                        Sign in
                    </Link>
                </p>
            </CardFooter>
        </Card>
    );
}

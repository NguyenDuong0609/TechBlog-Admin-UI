"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardBody, CardHeader, CardFooter, Button, Input } from "@/components/ui";
import { User, Mail, Lock, AlertCircle, Eye, EyeOff, Check, Circle } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { scaleIn } from "@/motion/variants";
import { SiteSelectorCards } from "@/components/auth/SiteSelectorCards";
import { cn } from "@/lib/utils";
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
    const [showPassword, setShowPassword] = useState(false);
    const [formData, setFormData] = useState({
        first_name: "",
        last_name: "",
        email: "",
        password: "",
        agreeTerms: false,
    });

    const passwordCriteria = useMemo(() => {
        const pwd = formData.password;
        return [
            { label: "At least 8 characters", met: pwd.length >= 8 },
            { label: "Uppercase & lowercase letters", met: /[a-z]/.test(pwd) && /[A-Z]/.test(pwd) },
            { label: "At least one number", met: /\d/.test(pwd) },
            { label: "At least one special character", met: /[^A-Za-z0-9]/.test(pwd) },
        ];
    }, [formData.password]);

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
        <Card className="bg-white border border-slate-300 shadow-md">
            <CardHeader
                title="Create account"
                subtitle={`Create an account for ${projects.find((project) => project.id === projectId)?.name ?? "your project"}`}
                className="text-center pb-6"
            />
            <CardBody className="px-6 sm:px-8 pb-8">
                <form onSubmit={handleSubmit} className="space-y-5">
                    <AnimatePresence mode="wait">
                        {error && (
                            <motion.div
                                key="signup-error"
                                variants={scaleIn}
                                initial="initial"
                                animate="animate"
                                exit="exit"
                                className="flex items-center gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium"
                            >
                                <AlertCircle size={16} className="shrink-0" />
                                <span>{error}</span>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <SiteSelectorCards
                        projects={projects}
                        value={projectId}
                        onChange={(nextId) => {
                            setProjectId(nextId);
                            if (error) setError(null);
                        }}
                        label="Site"
                    />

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
                        placeholder={projectId === "furniture" ? "admin@furniture.com" : "developer@example.com"}
                        value={formData.email}
                        onChange={handleChange}
                        leftIcon={Mail}
                        fullWidth
                        required
                    />
                    <div className="space-y-2.5">
                        <Input
                            label="Password"
                            name="password"
                            type={showPassword ? "text" : "password"}
                            placeholder="••••••••"
                            value={formData.password}
                            onChange={handleChange}
                            leftIcon={Lock}
                            rightIcon={showPassword ? EyeOff : Eye}
                            onRightIconClick={() => setShowPassword((prev) => !prev)}
                            fullWidth
                            required
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 rounded-xl bg-slate-50 border border-slate-200/70 p-2.5">
                            {passwordCriteria.map((criterion) => (
                                <div
                                    key={criterion.label}
                                    className={cn(
                                        "flex items-center gap-1.5 text-[11px] font-medium transition-colors",
                                        criterion.met ? "text-emerald-700" : "text-slate-500",
                                    )}
                                >
                                    {criterion.met ? (
                                        <Check size={12} className="text-emerald-600 shrink-0" />
                                    ) : (
                                        <Circle size={12} className="text-slate-300 shrink-0" />
                                    )}
                                    <span>{criterion.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>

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
            <CardFooter className="text-center justify-center border-t border-slate-200 py-6 px-8">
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

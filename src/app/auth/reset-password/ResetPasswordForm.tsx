"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardBody, CardHeader, CardFooter, Button, Input } from "@/components/ui";
import { Mail, ArrowLeft, AlertCircle } from "lucide-react";
import { authApi } from "@/lib/api/auth.api";
import type { ProjectId } from "@/modules/project-modules";

interface ResetPasswordFormProps {
    projects: Array<{ id: ProjectId; name: string }>;
}

export default function ResetPasswordForm({ projects }: ResetPasswordFormProps) {
    const [projectId, setProjectId] = useState<ProjectId>(projects[0]?.id ?? "techblog");
    const [isLoading, setIsLoading] = useState(false);
    const [isSent, setIsSent] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [email, setEmail] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        try {
            await authApi.requestPasswordReset(projectId, email);
            setIsSent(true);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Failed to send reset link");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Card className="border border-slate-200/60 shadow-sm">
            <CardHeader
                title="Reset password"
                subtitle="We’ll send you a secure reset link"
                className="text-center pb-6"
            />
            <CardBody className="px-6 sm:px-8 pb-8">
                {isSent ? (
                    <div className="text-center space-y-5 py-6 animation-in fade-in duration-500">
                        <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto border border-blue-100 shadow-sm">
                            <Mail className="w-7 h-7 text-blue-600" />
                        </div>
                        <div className="space-y-2">
                            <h3 className="text-lg font-bold text-slate-900 tracking-tight">Security link sent</h3>
                            <p className="text-xs text-slate-500 leading-relaxed max-w-[280px] mx-auto font-medium">
                                If an account exists, a secure reset link has been sent to: <br />
                                <span className="text-slate-900 font-bold mt-1 block px-2 py-1 bg-slate-100 rounded inline-block">{email}</span>
                            </p>
                        </div>
                    </div>
                ) : (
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
                        <Input
                            label="Email address"
                            name="email"
                            type="email"
                            placeholder="developer@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            leftIcon={Mail}
                            fullWidth
                            required
                        />
                        <Button type="submit" fullWidth isLoading={isLoading} className="h-11 text-sm font-bold shadow-sm bg-blue-600 hover:bg-blue-700">
                            Send reset link
                        </Button>
                    </form>
                )}
            </CardBody>
            <CardFooter className="text-center justify-center border-t border-slate-100/60 py-6 px-8">
                <Link
                    href="/auth/sign-in"
                    className="inline-flex items-center gap-2.5 text-xs font-bold text-blue-600 hover:text-blue-500 transition-colors"
                >
                    <ArrowLeft size={16} />
                    Back to sign in
                </Link>
            </CardFooter>
        </Card>
    );
}

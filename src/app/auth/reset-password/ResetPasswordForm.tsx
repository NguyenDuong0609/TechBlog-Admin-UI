"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardBody, CardHeader, CardFooter, Button, Input } from "@/components/ui";
import { Mail, ArrowLeft, AlertCircle, KeyRound, Lock, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { scaleIn, fadeInUp } from "@/motion/variants";
import { SiteSelectorCards } from "@/components/auth/SiteSelectorCards";
import { cn } from "@/lib/utils";
import { authApi } from "@/lib/api/auth.api";
import type { ProjectId } from "@/modules/project-modules";

interface ResetPasswordFormProps {
    projects: Array<{ id: ProjectId; name: string }>;
}

export default function ResetPasswordForm({ projects }: ResetPasswordFormProps) {
    const [projectId, setProjectId] = useState<ProjectId>(projects[0]?.id ?? "techblog");
    const [step, setStep] = useState<"request" | "confirm">("request");
    const [isLoading, setIsLoading] = useState(false);
    const [isSent, setIsSent] = useState(false);
    const [isResetComplete, setIsResetComplete] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [email, setEmail] = useState("");
    const [token, setToken] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        if (typeof window === "undefined") return;
        const params = new URLSearchParams(window.location.search);
        const queryToken = params.get("token");
        if (queryToken) {
            setToken(queryToken);
            setStep("confirm");
        }
    }, []);

    const handleRequestSubmit = async (e: React.FormEvent) => {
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

    const handleConfirmSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        try {
            await authApi.confirmPasswordReset(projectId, token.trim(), newPassword);
            setIsResetComplete(true);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Failed to reset password");
        } finally {
            setIsLoading(false);
        }
    };

    const switchStep = (nextStep: "request" | "confirm") => {
        setStep(nextStep);
        setError(null);
        setIsSent(false);
        setIsResetComplete(false);
    };

    return (
        <Card className="bg-white border border-slate-300 shadow-md">
            <CardHeader
                title="Reset password"
                subtitle={
                    step === "request"
                        ? "We’ll send you a secure reset link"
                        : "Enter your reset token and choose a new password"
                }
                className="text-center pb-5"
            />
            <CardBody className="px-6 sm:px-8 pb-8">
                {/* Step Switcher Tabs */}
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 mb-5">
                    <button
                        type="button"
                        onClick={() => switchStep("request")}
                        className={cn(
                            "py-2 px-3 rounded-lg text-xs font-bold transition-all",
                            step === "request"
                                ? "bg-white text-slate-900 shadow-sm"
                                : "text-slate-500 hover:text-slate-700",
                        )}
                    >
                        1. Request Link
                    </button>
                    <button
                        type="button"
                        onClick={() => switchStep("confirm")}
                        className={cn(
                            "py-2 px-3 rounded-lg text-xs font-bold transition-all",
                            step === "confirm"
                                ? "bg-white text-slate-900 shadow-sm"
                                : "text-slate-500 hover:text-slate-700",
                        )}
                    >
                        2. Confirm Reset
                    </button>
                </div>

                <AnimatePresence mode="wait">
                    {step === "request" ? (
                        isSent ? (
                            <motion.div
                                key="reset-sent"
                                variants={scaleIn}
                                initial="initial"
                                animate="animate"
                                exit="exit"
                                className="text-center space-y-5 py-4"
                            >
                                <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto border border-blue-100 shadow-sm">
                                    <Mail className="w-7 h-7 text-blue-600" />
                                </div>
                                <div className="space-y-2">
                                    <h3 className="text-lg font-bold text-slate-900 tracking-tight">Security link sent</h3>
                                    <p className="text-xs text-slate-500 leading-relaxed max-w-[280px] mx-auto font-medium">
                                        If an account exists, a secure reset link has been sent to: <br />
                                        <span className="text-slate-900 font-bold mt-1 px-2 py-1 bg-slate-100 rounded inline-block">{email}</span>
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    fullWidth
                                    onClick={() => {
                                        setStep("confirm");
                                        setError(null);
                                    }}
                                    className="h-10 text-xs font-bold bg-blue-600 hover:bg-blue-700"
                                >
                                    Have a token? Enter new password
                                </Button>
                            </motion.div>
                        ) : (
                            <motion.form
                                key="reset-request-form"
                                variants={fadeInUp}
                                initial="initial"
                                animate="animate"
                                exit="exit"
                                onSubmit={handleRequestSubmit}
                                className="space-y-5"
                            >
                                <AnimatePresence mode="wait">
                                    {error && (
                                        <motion.div
                                            key="reset-request-error"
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

                                <Input
                                    label="Email address"
                                    name="email"
                                    type="email"
                                    placeholder={projectId === "furniture" ? "admin@furniture.com" : "developer@example.com"}
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value);
                                        if (error) setError(null);
                                    }}
                                    leftIcon={Mail}
                                    fullWidth
                                    required
                                />
                                <Button type="submit" fullWidth isLoading={isLoading} className="h-11 text-sm font-bold shadow-sm bg-blue-600 hover:bg-blue-700">
                                    Send reset link
                                </Button>
                            </motion.form>
                        )
                    ) : isResetComplete ? (
                        <motion.div
                            key="reset-complete"
                            variants={scaleIn}
                            initial="initial"
                            animate="animate"
                            exit="exit"
                            className="text-center space-y-5 py-4"
                        >
                            <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto border border-emerald-100 shadow-sm">
                                <CheckCircle2 className="w-7 h-7 text-emerald-600" />
                            </div>
                            <div className="space-y-2">
                                <h3 className="text-lg font-bold text-slate-900 tracking-tight">Password updated</h3>
                                <p className="text-xs text-slate-500 leading-relaxed max-w-[280px] mx-auto font-medium">
                                    Your password has been reset successfully. You can now sign in with your new credentials.
                                </p>
                            </div>
                            <Link
                                href="/auth/sign-in"
                                className="inline-flex w-full items-center justify-center h-10 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
                            >
                                Continue to Sign in
                            </Link>
                        </motion.div>
                    ) : (
                        <motion.form
                            key="reset-confirm-form"
                            variants={fadeInUp}
                            initial="initial"
                            animate="animate"
                            exit="exit"
                            onSubmit={handleConfirmSubmit}
                            className="space-y-5"
                        >
                            <AnimatePresence mode="wait">
                                {error && (
                                    <motion.div
                                        key="reset-confirm-error"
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

                            <Input
                                label="Reset Token"
                                name="token"
                                type="text"
                                placeholder="Paste reset token from email"
                                value={token}
                                onChange={(e) => {
                                    setToken(e.target.value);
                                    if (error) setError(null);
                                }}
                                leftIcon={KeyRound}
                                fullWidth
                                required
                            />
                            <Input
                                label="New Password"
                                name="newPassword"
                                type={showPassword ? "text" : "password"}
                                placeholder="••••••••"
                                value={newPassword}
                                onChange={(e) => {
                                    setNewPassword(e.target.value);
                                    if (error) setError(null);
                                }}
                                leftIcon={Lock}
                                rightIcon={showPassword ? EyeOff : Eye}
                                onRightIconClick={() => setShowPassword((prev) => !prev)}
                                fullWidth
                                required
                            />
                            <Button type="submit" fullWidth isLoading={isLoading} className="h-11 text-sm font-bold shadow-sm bg-blue-600 hover:bg-blue-700">
                                Confirm new password
                            </Button>
                        </motion.form>
                    )}
                </AnimatePresence>
            </CardBody>
            <CardFooter className="text-center justify-center border-t border-slate-200 py-6 px-8">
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

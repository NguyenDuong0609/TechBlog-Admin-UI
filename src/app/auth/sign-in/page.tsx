"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardBody, CardHeader, CardFooter, Button, Input } from "@/components/ui";
import { Mail, Lock, AlertCircle, ShieldCheck } from "lucide-react";
import { authApi } from "@/lib/api/auth.api";
import { setTokens } from "@/lib/api/http";
import { useAuthStore } from "@/store/auth.store";

export default function SignInPage() {
    const router = useRouter();
    const { setAuth } = useAuthStore();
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
            const payload = requires2FA
                ? formData
                : { email: formData.email, password: formData.password };
            const res = await authApi.signIn(payload);

            if (res.data?.requiresTwoFactor) {
                setRequires2FA(true);
                setIsLoading(false);
                return;
            }

            if (!res.data?.access_token) {
                throw new Error("Invalid authentication response");
            }

            setTokens(res.data.access_token, res.data.refresh_token);
            const meRes = await authApi.getMe();
            setAuth(meRes.data, res.data.access_token, res.data.refresh_token);
            router.push("/admin/dashboard");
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
                subtitle="Access your TechBlog Admin workspace"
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

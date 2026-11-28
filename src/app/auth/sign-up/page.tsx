"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardBody, CardHeader, CardFooter, Button, Input } from "@/components/ui";
import { User, Mail, Lock, AlertCircle } from "lucide-react";
import { authApi } from "@/lib/api/auth.api";
import { setTokens } from "@/lib/api/http";
import { useAuthStore } from "@/store/auth.store";

export default function SignUpPage() {
    const router = useRouter();
    const { setAuth } = useAuthStore();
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
            const res = await authApi.signUp({
                first_name: formData.first_name,
                last_name: formData.last_name,
                email: formData.email,
                password: formData.password,
            });
            if (!res.data?.access_token) {
                throw new Error("Registration succeeded, please sign in.");
            }
            setTokens(res.data.access_token, res.data.refresh_token);
            const meRes = await authApi.getMe();
            setAuth(meRes.data, res.data.access_token, res.data.refresh_token);
            router.push("/admin/dashboard");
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
                subtitle="Start publishing technical content on TechBlog"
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

"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardBody, Button, Input, Avatar, Badge } from "@/components/ui";
import { cn } from "@/lib/utils";
import { User, Save, Loader2, CheckCircle2, AlertCircle, Upload, ShieldCheck, MailCheck } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { fadeInUp } from "@/motion/variants";
import { useAuthStore } from "@/store/auth.store";
import { usersApi } from "@/modules/techblog/users/api";
import { authApi } from "@/lib/api/auth.api";
import { mediaApi } from "@/lib/api/media.api";
import { toast } from "@/lib/toast";
import { getUserFullName, getUserRoleName } from "@/types/api";

const FurnitureProfilePage = dynamic(
    () => import("@/modules/furniture/pages/ProfilePage"),
);

function TechBlogProfilePage() {
    const { user, setUser } = useAuthStore();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [activeTab, setActiveTab] = useState<"info" | "security">("info");
    const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

    // 2FA & Email Verification state
    const [twoFactorPassword, setTwoFactorPassword] = useState("");
    const [twoFactorSecret, setTwoFactorSecret] = useState<{ secret: string; otpauthUrl?: string; qrCodeDataUrl?: string } | null>(null);
    const [twoFactorCode, setTwoFactorCode] = useState("");
    const [twoFactorBusy, setTwoFactorBusy] = useState(false);
    const [verifyToken, setVerifyToken] = useState("");
    const [verifyBusy, setVerifyBusy] = useState(false);

    const [profile, setProfile] = useState({
        first_name: "",
        last_name: "",
        email: "",
        phone_number: "",
        bio: "",
        avatar: "",
        website: "",
        twitter: "",
        github: "",
    });

    useEffect(() => {
        usersApi
            .getMe()
            .then((res) => {
                const u = res.data;
                setUser({
                    ...u,
                    permissions: u.permissions ?? user?.permissions,
                });
                setProfile({
                    first_name: u.first_name || "",
                    last_name: u.last_name || "",
                    email: u.email || "",
                    phone_number: u.phone_number || "",
                    bio: u.bio || "",
                    avatar: u.avatar || "",
                    website: u.website || "",
                    twitter: u.socialLinks?.twitter || "",
                    github: u.socialLinks?.github || "",
                });
            })
            .catch(() => {
                if (user) {
                    setProfile((prev) => ({
                        ...prev,
                        first_name: user.first_name || "",
                        last_name: user.last_name || "",
                        email: user.email || "",
                    }));
                }
            })
            .finally(() => setLoading(false));
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setProfile((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);
        try {
            const res = await usersApi.updateMe({
                first_name: profile.first_name,
                last_name: profile.last_name,
                phone_number: profile.phone_number || undefined,
                bio: profile.bio || undefined,
                avatar: profile.avatar || undefined,
                website: profile.website || undefined,
                socialLinks: {
                    ...(profile.twitter ? { twitter: profile.twitter } : {}),
                    ...(profile.github ? { github: profile.github } : {}),
                },
            });
            setUser({
                ...res.data,
                permissions: res.data.permissions ?? user?.permissions,
            });
            setMessage({ type: "success", text: "Profile updated successfully." });
            toast.success("Profile updated successfully");
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Failed to update profile";
            setMessage({ type: "error", text: msg });
            toast.error(msg);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex bg-white h-96 items-center justify-center rounded-xl shadow-sm border border-slate-200">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            </div>
        );
    }

    const fullName = getUserFullName({ first_name: profile.first_name, last_name: profile.last_name, email: profile.email });
    const roleName = getUserRoleName(user?.role);
    const userExt = user as unknown as { isEmailVerified?: boolean; emailVerified?: boolean; twoFactorEnabled?: boolean } | null;
    const isEmailVerified = Boolean(userExt?.isEmailVerified ?? userExt?.emailVerified);
    const is2FAEnabled = Boolean(userExt?.twoFactorEnabled);

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Profile"
                description="Manage your personal information, security, and 2FA"
                icon={User}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Profile" },
                ]}
            />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* Profile Summary Card */}
                <Card className="lg:col-span-1">
                    <CardBody className="flex flex-col items-center text-center py-8 space-y-4">
                        <Avatar name={fullName} src={profile.avatar} size="xl" />
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">{fullName}</h2>
                            <p className="text-slate-500 text-xs mt-0.5">{profile.email}</p>
                        </div>
                        <div className="flex flex-wrap justify-center gap-2">
                            <Badge variant={user?.isActive !== false ? "success" : "danger"} dot>
                                {user?.isActive !== false ? "Active" : "Locked"}
                            </Badge>
                            <Badge variant="info">{roleName}</Badge>
                        </div>
                        <div className="w-full pt-4 border-t border-slate-200 space-y-2 text-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500 flex items-center gap-1.5">
                                    <MailCheck size={14} /> Email
                                </span>
                                <Badge variant={isEmailVerified ? "success" : "warning"} size="sm">
                                    {isEmailVerified ? "Verified" : "Unverified"}
                                </Badge>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500 flex items-center gap-1.5">
                                    <ShieldCheck size={14} /> 2FA
                                </span>
                                <Badge variant={is2FAEnabled ? "success" : "default"} size="sm">
                                    {is2FAEnabled ? "Enabled" : "Disabled"}
                                </Badge>
                            </div>
                        </div>
                    </CardBody>
                </Card>

                {/* Right Tabs Column */}
                <div className="lg:col-span-2 space-y-4">
                    <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
                        {([
                            { key: "info", label: "Thông tin cá nhân" },
                            { key: "security", label: "Bảo mật & 2FA" },
                        ] as const).map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setActiveTab(tab.key)}
                                className={cn(
                                    "relative px-4 py-2 text-xs font-bold rounded-lg transition-colors",
                                    activeTab === tab.key ? "text-white" : "text-slate-600 hover:text-slate-900",
                                )}
                            >
                                {activeTab === tab.key && (
                                    <motion.span
                                        layoutId="techblog-profile-tab"
                                        className="absolute inset-0 rounded-lg bg-indigo-600"
                                        transition={{ duration: 0.2, ease: "easeOut" }}
                                    />
                                )}
                                <span className="relative z-10">{tab.label}</span>
                            </button>
                        ))}
                    </div>

                    <AnimatePresence mode="wait">
                        {activeTab === "info" ? (
                            <motion.div
                                key="tab-info"
                                variants={fadeInUp}
                                initial="initial"
                                animate="animate"
                                exit="exit"
                            >
                                <Card>
                                    <CardBody>
                                        <form onSubmit={handleSubmit} className="space-y-6">
                                            <h3 className="text-base font-bold text-slate-800">Personal Information</h3>

                                            {message && (
                                                <div
                                                    className={cn(
                                                        "flex items-center gap-2 p-3 rounded-lg text-xs font-medium",
                                                        message.type === "success"
                                                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                                            : "bg-red-50 text-red-700 border border-red-200",
                                                    )}
                                                >
                                                    {message.type === "success" ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                                                    <span>{message.text}</span>
                                                </div>
                                            )}

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <Input label="First Name" name="first_name" value={profile.first_name} onChange={handleChange} fullWidth />
                                                <Input label="Last Name" name="last_name" value={profile.last_name} onChange={handleChange} fullWidth />
                                                <Input label="Email" name="email" type="email" value={profile.email} disabled fullWidth />
                                                <Input label="Phone Number" name="phone_number" value={profile.phone_number} onChange={handleChange} fullWidth />
                                            </div>

                                            <div className="flex items-end gap-3">
                                                <div className="flex-1">
                                                    <Input label="Avatar URL" name="avatar" value={profile.avatar} onChange={handleChange} fullWidth />
                                                </div>
                                                <label className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-sm font-medium cursor-pointer transition-colors">
                                                    {uploadingAvatar ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                                                    <span>{uploadingAvatar ? "Uploading..." : "Upload"}</span>
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        className="hidden"
                                                        disabled={uploadingAvatar}
                                                        onChange={async (e) => {
                                                            const file = e.target.files?.[0];
                                                            if (!file) return;
                                                            setUploadingAvatar(true);
                                                            try {
                                                                const res = await mediaApi.upload(file);
                                                                const url = res.data?.url;
                                                                if (url) {
                                                                    setProfile((prev) => ({ ...prev, avatar: url }));
                                                                    toast.success("Avatar uploaded. Click Save Profile to apply.");
                                                                }
                                                            } catch (err) {
                                                                toast.error(err instanceof Error ? err.message : "Failed to upload avatar");
                                                            } finally {
                                                                setUploadingAvatar(false);
                                                                e.target.value = "";
                                                            }
                                                        }}
                                                    />
                                                </label>
                                            </div>

                                            <div className="space-y-1.5">
                                                <label className="text-sm font-medium text-slate-700">Bio</label>
                                                <textarea
                                                    name="bio"
                                                    value={profile.bio}
                                                    onChange={handleChange}
                                                    rows={3}
                                                    className="w-full px-4 py-2.5 rounded-lg bg-white border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                                />
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                <Input label="Website" name="website" value={profile.website} onChange={handleChange} fullWidth />
                                                <Input label="Twitter" name="twitter" value={profile.twitter} onChange={handleChange} fullWidth />
                                                <Input label="GitHub" name="github" value={profile.github} onChange={handleChange} fullWidth />
                                            </div>

                                            <div className="flex justify-end">
                                                <Button type="submit" icon={Save} isLoading={saving}>
                                                    Save Profile
                                                </Button>
                                            </div>
                                        </form>
                                    </CardBody>
                                </Card>
                            </motion.div>
                        ) : (
                            <motion.div
                                key="tab-security"
                                variants={fadeInUp}
                                initial="initial"
                                animate="animate"
                                exit="exit"
                            >
                                <Card>
                                    <CardBody className="space-y-6">
                                        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                                            <ShieldCheck className="w-5 h-5 text-indigo-600" />
                                            <h3 className="text-base font-bold text-slate-800">Security & Verification</h3>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="space-y-3 p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                                                <h4 className="text-sm font-semibold text-slate-800">Two-Factor Authentication (TOTP)</h4>
                                                <p className="text-xs text-slate-500">
                                                    Setup, enable, or disable authenticator-app 2FA for your account.
                                                </p>
                                                <Input
                                                    label="Current Password"
                                                    type="password"
                                                    value={twoFactorPassword}
                                                    onChange={(e) => setTwoFactorPassword(e.target.value)}
                                                    fullWidth
                                                />
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="secondary"
                                                    isLoading={twoFactorBusy}
                                                    disabled={!twoFactorPassword}
                                                    onClick={async () => {
                                                        setTwoFactorBusy(true);
                                                        try {
                                                            const res = await authApi.setupTwoFactor(twoFactorPassword);
                                                            setTwoFactorSecret(res.data);
                                                            toast.success("2FA secret generated. Scan or enter it in your authenticator app.");
                                                        } catch (err) {
                                                            toast.error(err instanceof Error ? err.message : "Failed to setup 2FA");
                                                        } finally {
                                                            setTwoFactorBusy(false);
                                                        }
                                                    }}
                                                >
                                                    Generate Secret
                                                </Button>
                                                {twoFactorSecret && (
                                                    <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-2">
                                                        {twoFactorSecret.qrCodeDataUrl && (
                                                            // eslint-disable-next-line @next/next/no-img-element
                                                            <img src={twoFactorSecret.qrCodeDataUrl} alt="2FA QR Code" className="w-36 h-36" />
                                                        )}
                                                        <p className="text-xs font-mono break-all text-slate-700">
                                                            Secret: {twoFactorSecret.secret}
                                                        </p>
                                                    </div>
                                                )}
                                                <Input
                                                    label="6-digit TOTP Code"
                                                    placeholder="123456"
                                                    value={twoFactorCode}
                                                    onChange={(e) => setTwoFactorCode(e.target.value)}
                                                    fullWidth
                                                />
                                                <div className="flex flex-wrap gap-2">
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        isLoading={twoFactorBusy}
                                                        disabled={!twoFactorCode.trim()}
                                                        onClick={async () => {
                                                            setTwoFactorBusy(true);
                                                            try {
                                                                await authApi.enableTwoFactor(twoFactorCode.trim());
                                                                toast.success("2FA enabled");
                                                                setTwoFactorCode("");
                                                                setTwoFactorSecret(null);
                                                            } catch (err) {
                                                                toast.error(err instanceof Error ? err.message : "Failed to enable 2FA");
                                                            } finally {
                                                                setTwoFactorBusy(false);
                                                            }
                                                        }}
                                                    >
                                                        Enable 2FA
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="danger"
                                                        isLoading={twoFactorBusy}
                                                        disabled={!twoFactorPassword || !twoFactorCode.trim()}
                                                        onClick={async () => {
                                                            setTwoFactorBusy(true);
                                                            try {
                                                                await authApi.disableTwoFactor(twoFactorPassword, twoFactorCode.trim());
                                                                toast.success("2FA disabled");
                                                                setTwoFactorCode("");
                                                            } catch (err) {
                                                                toast.error(err instanceof Error ? err.message : "Failed to disable 2FA");
                                                            } finally {
                                                                setTwoFactorBusy(false);
                                                            }
                                                        }}
                                                    >
                                                        Disable 2FA
                                                    </Button>
                                                </div>
                                            </div>

                                            <div className="space-y-3 p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                                                <div className="flex items-center gap-2">
                                                    <MailCheck className="w-4 h-4 text-indigo-600" />
                                                    <h4 className="text-sm font-semibold text-slate-800">Email Verification</h4>
                                                </div>
                                                <p className="text-xs text-slate-500">
                                                    Request a verification email or confirm with a verification token.
                                                </p>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="secondary"
                                                    isLoading={verifyBusy}
                                                    onClick={async () => {
                                                        setVerifyBusy(true);
                                                        try {
                                                            await authApi.requestEmailVerification();
                                                            toast.success("Verification email sent");
                                                        } catch (err) {
                                                            toast.error(err instanceof Error ? err.message : "Failed to send verification email");
                                                        } finally {
                                                            setVerifyBusy(false);
                                                        }
                                                    }}
                                                >
                                                    Send Verification Email
                                                </Button>
                                                <div className="flex gap-2 pt-2">
                                                    <Input
                                                        placeholder="Paste verification token..."
                                                        value={verifyToken}
                                                        onChange={(e) => setVerifyToken(e.target.value)}
                                                        fullWidth
                                                    />
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        isLoading={verifyBusy}
                                                        disabled={!verifyToken.trim()}
                                                        onClick={async () => {
                                                            setVerifyBusy(true);
                                                            try {
                                                                await authApi.confirmEmailVerification(verifyToken.trim());
                                                                toast.success("Email verified");
                                                                setVerifyToken("");
                                                            } catch (err) {
                                                                toast.error(err instanceof Error ? err.message : "Verification failed");
                                                            } finally {
                                                                setVerifyBusy(false);
                                                            }
                                                        }}
                                                    >
                                                        Verify
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    </CardBody>
                                </Card>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </PageWrapper>
    );
}

export default function ProfilePage() {
    const projectId = useAuthStore((state) => state.projectId);
    return projectId === "furniture" ? <FurnitureProfilePage /> : <TechBlogProfilePage />;
}

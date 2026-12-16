"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { projectQueryKey } from "@/lib/query-keys";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Avatar, Badge, Button, Card, CardBody, Input, Modal } from "@/components/ui";
import { useUpdateFurnitureProfile, useFurnitureProfile } from "../hooks";
import { furnitureApi, type FurnitureProfile } from "../api";
import { formatDateTime } from "../format";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { fadeInUp } from "@/motion/variants";
import { KeyRound, LogOut, MailCheck, MapPin, Plus, Save, ShieldCheck, Trash2, User } from "lucide-react";

function ProfileForm({ profile }: { profile: FurnitureProfile }) {
    const updateMutation = useUpdateFurnitureProfile();
    const [form, setForm] = useState({
        name: profile.name ?? "",
        phone: profile.phone ?? "",
        avatar: profile.avatar ?? "",
    });
    const [saved, setSaved] = useState(false);

    const handleSave = async () => {
        try {
            await updateMutation.mutateAsync({
                name: form.name.trim() || undefined,
                phone: form.phone.trim() || null,
                avatar: form.avatar.trim() || null,
            });
            setSaved(true);
            window.setTimeout(() => setSaved(false), 2500);
        } catch {
            // mutation toast handles the error
        }
    };

    return (
        <div className="space-y-4">
            <Input label="Name" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} fullWidth />
            <Input label="Email" value={profile.email} disabled fullWidth />
            <Input label="Phone" value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} fullWidth />
            <Input label="Avatar URL" value={form.avatar} onChange={(event) => setForm((current) => ({ ...current, avatar: event.target.value }))} fullWidth />
            <div className="flex items-center justify-end gap-3 pt-2">
                {saved && <span className="text-sm text-emerald-600">Saved</span>}
                <Button icon={Save} onClick={handleSave} isLoading={updateMutation.isPending}>
                    Save changes
                </Button>
            </div>
        </div>
    );
}

export default function FurnitureProfilePage() {
    const queryClient = useQueryClient();
    const { data: profile, isLoading } = useFurnitureProfile();
    const [activeTab, setActiveTab] = useState<"info" | "security" | "addresses">("info");

    const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });
    const [changingPassword, setChangingPassword] = useState(false);
    const [twoFactorSetup, setTwoFactorSetup] = useState<{ secret: string; qrCodeDataUrl?: string } | null>(null);
    const [twoFactorToken, setTwoFactorToken] = useState("");
    const [twoFactorBusy, setTwoFactorBusy] = useState(false);

    const [isAddrModalOpen, setIsAddrModalOpen] = useState(false);
    const [addrForm, setAddrForm] = useState({
        name: "",
        phone: "",
        address: "",
        city: "",
        district: "",
        ward: "",
        isDefault: false,
    });

    const addressesQuery = useQuery({
        queryKey: projectQueryKey(["furniture", "addresses"]),
        queryFn: async () => (await furnitureApi.addresses.list()).data || [],
    });

    const createAddressMutation = useMutation({
        mutationFn: () =>
            furnitureApi.addresses.create({
                name: addrForm.name.trim(),
                phone: addrForm.phone.trim(),
                address: addrForm.address.trim(),
                city: addrForm.city.trim() || undefined,
                district: addrForm.district.trim() || undefined,
                ward: addrForm.ward.trim() || undefined,
                isDefault: addrForm.isDefault,
            }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "addresses"]) });
            toast.success("Address added");
            setIsAddrModalOpen(false);
            setAddrForm({ name: "", phone: "", address: "", city: "", district: "", ward: "", isDefault: false });
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to add address"),
    });

    const setDefaultAddrMutation = useMutation({
        mutationFn: (id: number) => furnitureApi.addresses.setDefault(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "addresses"]) });
            toast.success("Default address updated");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to update default address"),
    });

    const deleteAddrMutation = useMutation({
        mutationFn: (id: number) => furnitureApi.addresses.remove(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["furniture", "addresses"]) });
            toast.success("Address deleted");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to delete address"),
    });

    const profileExt = profile as unknown as { isEmailVerified?: boolean; emailVerified?: boolean; twoFactorEnabled?: boolean } | undefined;
    const isEmailVerified = Boolean(profileExt?.isEmailVerified ?? profileExt?.emailVerified);
    const is2FAEnabled = Boolean(profileExt?.twoFactorEnabled);

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Profile"
                description="Manage your admin account, security, and saved addresses"
                icon={User}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/profile" },
                    { label: "Profile" },
                ]}
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 items-start">
                {/* Profile Summary Card */}
                <Card className="lg:col-span-1">
                    <CardBody className="flex flex-col items-center gap-4 text-center py-8">
                        <Avatar name={profile?.name || profile?.email || "Admin"} src={profile?.avatar ?? undefined} size="xl" />
                        <div>
                            <p className="text-lg font-bold text-slate-900">{profile?.name || profile?.email}</p>
                            <p className="text-xs text-slate-500 mt-0.5">{profile?.email}</p>
                        </div>
                        <div className="flex flex-wrap justify-center gap-2">
                            {(profile?.roles ?? []).map((role) => (
                                <Badge key={role.id} variant={role.name === "ADMIN" ? "danger" : "info"}>{role.name}</Badge>
                            ))}
                        </div>
                        <div className="w-full pt-4 border-t border-slate-100 space-y-2 text-xs">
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
                        {profile?.createdAt && <p className="text-[11px] text-slate-400">Joined {formatDateTime(profile.createdAt)}</p>}
                    </CardBody>
                </Card>

                {/* Right Tabs Column */}
                <div className="lg:col-span-2 space-y-4">
                    <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
                        {([
                            { key: "info", label: "Thông tin cá nhân" },
                            { key: "security", label: "Bảo mật & 2FA" },
                            { key: "addresses", label: "Sổ địa chỉ" },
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
                                        layoutId="furniture-profile-tab"
                                        className="absolute inset-0 rounded-lg bg-indigo-600"
                                        transition={{ duration: 0.2, ease: "easeOut" }}
                                    />
                                )}
                                <span className="relative z-10">{tab.label}</span>
                            </button>
                        ))}
                    </div>

                    <AnimatePresence mode="wait">
                        {activeTab === "info" && (
                            <motion.div key="tab-info" variants={fadeInUp} initial="initial" animate="animate" exit="exit">
                                <Card>
                                    <CardBody className="space-y-4">
                                        <h3 className="text-base font-bold text-slate-800">Account information</h3>
                                        {isLoading ? (
                                            <p className="text-sm text-slate-400">Loading profile...</p>
                                        ) : profile ? (
                                            <ProfileForm key={profile.id} profile={profile} />
                                        ) : (
                                            <p className="text-sm text-slate-400">Profile unavailable</p>
                                        )}
                                    </CardBody>
                                </Card>
                            </motion.div>
                        )}

                        {activeTab === "security" && (
                            <motion.div key="tab-security" variants={fadeInUp} initial="initial" animate="animate" exit="exit">
                                <Card>
                                    <CardBody className="space-y-6">
                                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                                            <div className="flex items-center gap-2">
                                                <ShieldCheck className="w-5 h-5 text-indigo-600" />
                                                <h3 className="text-base font-bold text-slate-800">Account Security & Sessions</h3>
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                <Button
                                                    size="sm"
                                                    variant="secondary"
                                                    icon={MailCheck}
                                                    onClick={async () => {
                                                        try {
                                                            await furnitureApi.profile.sendVerifyEmail();
                                                            toast.success("Verification email sent");
                                                        } catch (err) {
                                                            toast.error(err instanceof Error ? err.message : "Failed to send verification email");
                                                        }
                                                    }}
                                                >
                                                    Send Verify Email
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="danger"
                                                    icon={LogOut}
                                                    onClick={async () => {
                                                        try {
                                                            await furnitureApi.profile.logoutAll();
                                                            toast.success("Logged out from all devices");
                                                        } catch (err) {
                                                            toast.error(err instanceof Error ? err.message : "Failed to logout all");
                                                        }
                                                    }}
                                                >
                                                    Logout All Devices
                                                </Button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="space-y-3 p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                                                <div className="flex items-center gap-2">
                                                    <KeyRound className="w-4 h-4 text-indigo-600" />
                                                    <h4 className="text-sm font-semibold text-slate-800">Change Password</h4>
                                                </div>
                                                <Input
                                                    label="Current Password"
                                                    type="password"
                                                    value={passwords.currentPassword}
                                                    onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
                                                    fullWidth
                                                />
                                                <Input
                                                    label="New Password"
                                                    type="password"
                                                    value={passwords.newPassword}
                                                    onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
                                                    fullWidth
                                                />
                                                <Button
                                                    size="sm"
                                                    isLoading={changingPassword}
                                                    disabled={!passwords.currentPassword || !passwords.newPassword}
                                                    onClick={async () => {
                                                        setChangingPassword(true);
                                                        try {
                                                            await furnitureApi.profile.changePassword(passwords);
                                                            toast.success("Password changed");
                                                            setPasswords({ currentPassword: "", newPassword: "" });
                                                        } catch (err) {
                                                            toast.error(err instanceof Error ? err.message : "Failed to change password");
                                                        } finally {
                                                            setChangingPassword(false);
                                                        }
                                                    }}
                                                >
                                                    Update Password
                                                </Button>
                                            </div>

                                            <div className="space-y-3 p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                                                <h4 className="text-sm font-semibold text-slate-800">Two-Factor Authentication (2FA)</h4>
                                                <Button
                                                    size="sm"
                                                    variant="secondary"
                                                    isLoading={twoFactorBusy}
                                                    onClick={async () => {
                                                        setTwoFactorBusy(true);
                                                        try {
                                                            const res = await furnitureApi.profile.generate2FA();
                                                            setTwoFactorSetup(res.data);
                                                            toast.success("2FA secret generated");
                                                        } catch (err) {
                                                            toast.error(err instanceof Error ? err.message : "Failed to generate 2FA secret");
                                                        } finally {
                                                            setTwoFactorBusy(false);
                                                        }
                                                    }}
                                                >
                                                    Generate 2FA Secret
                                                </Button>
                                                {twoFactorSetup && (
                                                    <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-2">
                                                        {twoFactorSetup.qrCodeDataUrl && (
                                                            // eslint-disable-next-line @next/next/no-img-element
                                                            <img src={twoFactorSetup.qrCodeDataUrl} alt="2FA QR" className="w-32 h-32" />
                                                        )}
                                                        <p className="text-xs font-mono break-all text-slate-700">
                                                            Secret: {twoFactorSetup.secret}
                                                        </p>
                                                    </div>
                                                )}
                                                <Input
                                                    label="6-digit Token"
                                                    placeholder="123456"
                                                    value={twoFactorToken}
                                                    onChange={(e) => setTwoFactorToken(e.target.value)}
                                                    fullWidth
                                                />
                                                <div className="flex gap-2">
                                                    <Button
                                                        size="sm"
                                                        isLoading={twoFactorBusy}
                                                        disabled={!twoFactorToken.trim()}
                                                        onClick={async () => {
                                                            setTwoFactorBusy(true);
                                                            try {
                                                                await furnitureApi.profile.enable2FA(twoFactorToken.trim());
                                                                toast.success("2FA enabled");
                                                                setTwoFactorToken("");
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
                                                        size="sm"
                                                        variant="danger"
                                                        isLoading={twoFactorBusy}
                                                        disabled={!twoFactorToken.trim()}
                                                        onClick={async () => {
                                                            setTwoFactorBusy(true);
                                                            try {
                                                                await furnitureApi.profile.disable2FA(twoFactorToken.trim());
                                                                toast.success("2FA disabled");
                                                                setTwoFactorToken("");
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
                                        </div>
                                    </CardBody>
                                </Card>
                            </motion.div>
                        )}

                        {activeTab === "addresses" && (
                            <motion.div key="tab-addresses" variants={fadeInUp} initial="initial" animate="animate" exit="exit">
                                <Card>
                                    <CardBody className="space-y-4">
                                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                            <div className="flex items-center gap-2">
                                                <MapPin className="w-5 h-5 text-indigo-600" />
                                                <h3 className="text-base font-bold text-slate-800">Saved Addresses</h3>
                                            </div>
                                            <Button size="sm" icon={Plus} onClick={() => setIsAddrModalOpen(true)}>
                                                Add Address
                                            </Button>
                                        </div>
                                        {(addressesQuery.data || []).length === 0 ? (
                                            <p className="text-sm text-slate-400">No saved addresses yet.</p>
                                        ) : (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                {(addressesQuery.data || []).map((addr) => (
                                                    <div key={addr.id} className="p-3.5 rounded-xl border border-slate-200 flex items-start justify-between gap-2">
                                                        <div className="text-sm space-y-0.5">
                                                            <div className="flex items-center gap-2">
                                                                <span className="font-semibold text-slate-800">{addr.name}</span>
                                                                <span className="text-slate-500">{addr.phone}</span>
                                                                {addr.isDefault && <Badge variant="success" size="sm">Default</Badge>}
                                                            </div>
                                                            <p className="text-xs text-slate-600">
                                                                {[addr.address, addr.ward, addr.district, addr.city].filter(Boolean).join(", ")}
                                                            </p>
                                                        </div>
                                                        <div className="flex gap-1 shrink-0">
                                                            {!addr.isDefault && (
                                                                <Button size="sm" variant="ghost" onClick={() => setDefaultAddrMutation.mutate(addr.id)}>
                                                                    Set Default
                                                                </Button>
                                                            )}
                                                            <Button
                                                                size="sm"
                                                                variant="ghost"
                                                                className="text-red-500 hover:bg-red-50"
                                                                onClick={() => deleteAddrMutation.mutate(addr.id)}
                                                            >
                                                                <Trash2 size={14} />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            <Modal
                isOpen={isAddrModalOpen}
                onClose={() => setIsAddrModalOpen(false)}
                title="Add Shipping Address"
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={() => setIsAddrModalOpen(false)}>Cancel</Button>
                        <Button
                            isLoading={createAddressMutation.isPending}
                            disabled={!addrForm.name.trim() || !addrForm.phone.trim() || !addrForm.address.trim()}
                            onClick={() => createAddressMutation.mutate()}
                        >
                            Save Address
                        </Button>
                    </div>
                }
            >
                <div className="space-y-3">
                    <Input label="Recipient Name" value={addrForm.name} onChange={(e) => setAddrForm((a) => ({ ...a, name: e.target.value }))} fullWidth required />
                    <Input label="Phone (10 digits starting with 0)" value={addrForm.phone} onChange={(e) => setAddrForm((a) => ({ ...a, phone: e.target.value }))} fullWidth required />
                    <Input label="Street Address" value={addrForm.address} onChange={(e) => setAddrForm((a) => ({ ...a, address: e.target.value }))} fullWidth required />
                    <div className="grid grid-cols-3 gap-2">
                        <Input label="Ward" value={addrForm.ward} onChange={(e) => setAddrForm((a) => ({ ...a, ward: e.target.value }))} fullWidth />
                        <Input label="District" value={addrForm.district} onChange={(e) => setAddrForm((a) => ({ ...a, district: e.target.value }))} fullWidth />
                        <Input label="City" value={addrForm.city} onChange={(e) => setAddrForm((a) => ({ ...a, city: e.target.value }))} fullWidth />
                    </div>
                    <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={addrForm.isDefault}
                            onChange={(e) => setAddrForm((a) => ({ ...a, isDefault: e.target.checked }))}
                            className="h-4 w-4 accent-indigo-600"
                        />
                        Set as default address
                    </label>
                </div>
            </Modal>
        </PageWrapper>
    );
}

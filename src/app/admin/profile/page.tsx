"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/common";
import { Card, CardBody, Button, Input, Avatar, Badge } from "@/components/ui";
import { cn } from "@/lib/utils";
import { User, Save, Loader2, CheckCircle2, AlertCircle, Upload } from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import { usersApi } from "@/modules/techblog/users/api";
import { mediaApi } from "@/lib/api/media.api";
import { toast } from "@/lib/toast";
import { getUserFullName, getUserRoleName } from "@/types/api";

export default function ProfilePage() {
    const { user, setUser } = useAuthStore();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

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
                setUser(u);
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
    }, []);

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
            setUser(res.data);
            setMessage({ type: "success", text: "Profile updated successfully." });
            toast.success("Profile updated successfully");
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Failed to update profile";
            setMessage({
                type: "error",
                text: msg,
            });
            toast.error(msg);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex bg-white h-96 items-center justify-center rounded-xl shadow-sm border border-slate-100">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            </div>
        );
    }

    const fullName = getUserFullName({ first_name: profile.first_name, last_name: profile.last_name, email: profile.email });
    const roleName = getUserRoleName(user?.role);

    return (
        <div className="space-y-6">
            <PageHeader
                title="Profile"
                description="Manage your personal information"
                icon={User}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Profile" },
                ]}
            />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-1">
                    <CardBody className="flex flex-col items-center text-center py-8">
                        <div className="relative mb-4">
                            <Avatar name={fullName} src={profile.avatar} size="xl" />
                        </div>
                        <h2 className="text-xl font-semibold text-slate-800">{fullName}</h2>
                        <p className="text-slate-500 text-sm">{profile.email}</p>
                        <div className="flex items-center gap-2 mt-4">
                            <Badge variant={user?.isActive !== false ? "success" : "danger"} dot>
                                {user?.isActive !== false ? "Active" : "Locked"}
                            </Badge>
                            <Badge variant="info">{roleName}</Badge>
                        </div>
                    </CardBody>
                </Card>

                <Card className="lg:col-span-2">
                    <CardBody>
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <h3 className="text-lg font-semibold text-slate-800">Personal Information</h3>

                            {message && (
                                <div
                                    className={cn(
                                        "flex items-center gap-2 p-3 rounded-lg text-xs font-medium",
                                        message.type === "success"
                                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                            : "bg-red-50 text-red-700 border border-red-200"
                                    )}
                                >
                                    {message.type === "success" ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                                    <span>{message.text}</span>
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Input
                                    label="First Name"
                                    name="first_name"
                                    value={profile.first_name}
                                    onChange={handleChange}
                                    fullWidth
                                />
                                <Input
                                    label="Last Name"
                                    name="last_name"
                                    value={profile.last_name}
                                    onChange={handleChange}
                                    fullWidth
                                />
                                <Input
                                    label="Email"
                                    name="email"
                                    type="email"
                                    value={profile.email}
                                    disabled
                                    fullWidth
                                />
                                <Input
                                    label="Phone Number"
                                    name="phone_number"
                                    value={profile.phone_number}
                                    onChange={handleChange}
                                    fullWidth
                                />
                            </div>

                            <div className="flex items-end gap-3">
                                <div className="flex-1">
                                    <Input
                                        label="Avatar URL"
                                        name="avatar"
                                        value={profile.avatar}
                                        onChange={handleChange}
                                        fullWidth
                                    />
                                </div>
                                <label className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-sm font-medium cursor-pointer transition-colors">
                                    {uploadingAvatar ? (
                                        <Loader2 size={16} className="animate-spin" />
                                    ) : (
                                        <Upload size={16} />
                                    )}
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
                                <Input
                                    label="Website"
                                    name="website"
                                    value={profile.website}
                                    onChange={handleChange}
                                    fullWidth
                                />
                                <Input
                                    label="Twitter"
                                    name="twitter"
                                    value={profile.twitter}
                                    onChange={handleChange}
                                    fullWidth
                                />
                                <Input
                                    label="GitHub"
                                    name="github"
                                    value={profile.github}
                                    onChange={handleChange}
                                    fullWidth
                                />
                            </div>

                            <div className="flex justify-end">
                                <Button type="submit" icon={Save} isLoading={saving}>
                                    Save Profile
                                </Button>
                            </div>
                        </form>
                    </CardBody>
                </Card>
            </div>
        </div>
    );
}

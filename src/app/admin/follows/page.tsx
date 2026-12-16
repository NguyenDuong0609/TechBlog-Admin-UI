"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderOpen, Loader2, Search, UserCheck, UserMinus, UserPlus, Users } from "lucide-react";
import { motion } from "framer-motion";
import { transition } from "@/motion/transitions";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody, Input } from "@/components/ui";
import { followsApi } from "@/lib/api/follows.api";
import { useCategoryList } from "@/modules/techblog/categories/hooks/useCategories";
import { useUserList } from "@/modules/techblog/users/hooks/useUsers";
import { useAuthStore } from "@/store/auth.store";
import { projectQueryKey } from "@/lib/query-keys";
import { toast } from "@/lib/toast";
import { getUserFullName, type Category, type User } from "@/types/api";

export default function FollowsPage() {
    const queryClient = useQueryClient();
    const currentUser = useAuthStore((s) => s.user);
    const [authorIdentifier, setAuthorIdentifier] = useState("");
    const [searchedIdentifier, setSearchedIdentifier] = useState("");
    const [authorSearch, setAuthorSearch] = useState("");
    const [categorySearch, setCategorySearch] = useState("");

    const { data: allUsers = [] } = useUserList({ limit: 100 });
    const { data: allCategories = [] } = useCategoryList();

    const followingQuery = useQuery({
        queryKey: projectQueryKey(["follows", "my-following"]),
        queryFn: async () => {
            const res = await followsApi.getMyFollowing(0, 50);
            const d = res.data;
            return Array.isArray(d) ? d : d?.items || [];
        },
    });

    const followersQuery = useQuery({
        queryKey: projectQueryKey(["follows", "my-followers", currentUser?.id]),
        queryFn: async () => {
            const res = await followsApi.getUserFollowers(currentUser!.id, 0, 50);
            const d = res.data;
            return Array.isArray(d) ? d : d?.items || [];
        },
        enabled: !!currentUser?.id,
    });

    const followedCatsQuery = useQuery({
        queryKey: projectQueryKey(["follows", "my-categories"]),
        queryFn: async () => {
            const res = await followsApi.getMyFollowedCategories();
            const d = res.data;
            return Array.isArray(d) ? d : d?.items || [];
        },
    });

    const authorProfileQuery = useQuery({
        queryKey: projectQueryKey(["authors", "profile", searchedIdentifier]),
        queryFn: async () => (await followsApi.getAuthorProfile(searchedIdentifier)).data,
        enabled: !!searchedIdentifier,
    });

    const followUserMutation = useMutation({
        mutationFn: (id: string) => followsApi.followUser(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["follows"]) });
            toast.success("Followed author");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to follow author"),
    });

    const unfollowUserMutation = useMutation({
        mutationFn: (id: string) => followsApi.unfollowUser(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["follows"]) });
            toast.success("Unfollowed author");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to unfollow author"),
    });

    const followCatMutation = useMutation({
        mutationFn: (id: string) => followsApi.followCategory(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["follows"]) });
            toast.success("Subscribed to category");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to follow category"),
    });

    const unfollowCatMutation = useMutation({
        mutationFn: (id: string) => followsApi.unfollowCategory(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: projectQueryKey(["follows"]) });
            toast.success("Unsubscribed from category");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to unfollow category"),
    });

    const followingList: User[] = followingQuery.data || [];
    const followersList: User[] = followersQuery.data || [];
    const followedCats: Category[] = followedCatsQuery.data || [];
    const followingIds = new Set(followingList.map((u) => u.id));
    const followedCatIds = new Set(followedCats.map((c) => c.id));

    const filteredAuthors = useMemo(() => {
        const q = authorSearch.trim().toLowerCase();
        return allUsers
            .filter((u) => u.id !== currentUser?.id)
            .filter((u) => {
                if (!q) return true;
                return (
                    getUserFullName(u).toLowerCase().includes(q) ||
                    (u.email ?? "").toLowerCase().includes(q)
                );
            });
    }, [allUsers, currentUser?.id, authorSearch]);

    const filteredCategories = useMemo(() => {
        const q = categorySearch.trim().toLowerCase();
        if (!q) return allCategories;
        return allCategories.filter(
            (c) => c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q),
        );
    }, [allCategories, categorySearch]);

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Follows & Subscriptions"
                description="Follow authors, manage category subscriptions, and inspect author profiles"
                icon={UserPlus}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Follows" },
                ]}
            />

            <Card>
                <CardBody className="space-y-4">
                    <h2 className="text-sm font-semibold text-slate-800">Author Lookup</h2>
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            setSearchedIdentifier(authorIdentifier.trim());
                        }}
                        className="flex gap-2 max-w-xl"
                    >
                        <Input
                            placeholder="Enter author username or UUID..."
                            value={authorIdentifier}
                            onChange={(e) => setAuthorIdentifier(e.target.value)}
                            leftIcon={Search}
                            fullWidth
                        />
                        <Button type="submit" disabled={!authorIdentifier.trim()}>
                            Lookup
                        </Button>
                    </form>
                    {authorProfileQuery.isLoading ? (
                        <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                    ) : authorProfileQuery.error ? (
                        <p className="text-xs text-red-600">
                            {(authorProfileQuery.error as Error).message}
                        </p>
                    ) : authorProfileQuery.data ? (
                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
                            <div>
                                <p className="font-semibold text-slate-800">
                                    {getUserFullName(authorProfileQuery.data)}
                                </p>
                                <p className="text-xs text-slate-500">{authorProfileQuery.data.email}</p>
                            </div>
                            {followingIds.has(authorProfileQuery.data.id) ? (
                                <Button
                                    size="sm"
                                    variant="secondary"
                                    icon={UserMinus}
                                    onClick={() => unfollowUserMutation.mutate(authorProfileQuery.data.id)}
                                >
                                    Unfollow
                                </Button>
                            ) : (
                                <Button
                                    size="sm"
                                    icon={UserPlus}
                                    onClick={() => followUserMutation.mutate(authorProfileQuery.data.id)}
                                >
                                    Follow
                                </Button>
                            )}
                        </div>
                    ) : null}
                </CardBody>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardBody className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <UserCheck className="w-4 h-4 text-[#3525CD]" />
                                <h2 className="text-base font-semibold text-slate-800">
                                    Authors ({filteredAuthors.length})
                                </h2>
                            </div>
                            <Badge variant="primary" size="sm" className="tabular-nums">
                                Following {followingList.length}
                            </Badge>
                        </div>
                        <Input
                            placeholder="Filter authors..."
                            value={authorSearch}
                            onChange={(e) => setAuthorSearch(e.target.value)}
                            leftIcon={Search}
                            size="sm"
                            fullWidth
                        />
                        <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                            {filteredAuthors.length === 0 ? (
                                <p className="py-6 text-center text-xs text-slate-400">No matching authors.</p>
                            ) : (
                                filteredAuthors.map((user) => {
                                    const isFollowing = followingIds.has(user.id);
                                    return (
                                        <div key={user.id} className="flex items-center justify-between py-2.5 gap-2">
                                            <div className="min-w-0">
                                                <p className="text-sm font-medium text-slate-800 truncate">
                                                    {getUserFullName(user)}
                                                </p>
                                                <p className="text-xs text-slate-400 truncate">{user.email}</p>
                                            </div>
                                            <motion.div whileTap={{ scale: 0.96 }} transition={transition}>
                                                <Button
                                                    size="sm"
                                                    variant={isFollowing ? "secondary" : "primary"}
                                                    onClick={() =>
                                                        isFollowing
                                                            ? unfollowUserMutation.mutate(user.id)
                                                            : followUserMutation.mutate(user.id)
                                                    }
                                                >
                                                    {isFollowing ? "Unfollow" : "Follow"}
                                                </Button>
                                            </motion.div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </CardBody>
                </Card>

                <Card>
                    <CardBody className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <FolderOpen className="w-4 h-4 text-[#3525CD]" />
                                <h2 className="text-base font-semibold text-slate-800">
                                    Categories ({filteredCategories.length})
                                </h2>
                            </div>
                            <Badge variant="primary" size="sm" className="tabular-nums">
                                Subscribed {followedCats.length}
                            </Badge>
                        </div>
                        <Input
                            placeholder="Filter categories..."
                            value={categorySearch}
                            onChange={(e) => setCategorySearch(e.target.value)}
                            leftIcon={Search}
                            size="sm"
                            fullWidth
                        />
                        <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                            {filteredCategories.length === 0 ? (
                                <p className="py-6 text-center text-xs text-slate-400">No matching categories.</p>
                            ) : (
                                filteredCategories.map((cat) => {
                                    const isSub = followedCatIds.has(cat.id);
                                    return (
                                        <div key={cat.id} className="flex items-center justify-between py-2.5 gap-2">
                                            <div className="min-w-0">
                                                <p className="text-sm font-medium text-slate-800 truncate">{cat.name}</p>
                                                <p className="text-xs text-slate-400 font-mono">/{cat.slug}</p>
                                            </div>
                                            <motion.div whileTap={{ scale: 0.96 }} transition={transition}>
                                                <Button
                                                    size="sm"
                                                    variant={isSub ? "secondary" : "primary"}
                                                    onClick={() =>
                                                        isSub
                                                            ? unfollowCatMutation.mutate(cat.id)
                                                            : followCatMutation.mutate(cat.id)
                                                    }
                                                >
                                                    {isSub ? "Unsubscribe" : "Subscribe"}
                                                </Button>
                                            </motion.div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </CardBody>
                </Card>
            </div>

            <Card>
                <CardBody className="space-y-3">
                    <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-indigo-600" />
                        <h2 className="text-base font-semibold text-slate-800">
                            My Followers ({followersList.length})
                        </h2>
                    </div>
                    {followersQuery.isLoading ? (
                        <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                    ) : followersList.length === 0 ? (
                        <p className="text-sm text-slate-400">No followers yet.</p>
                    ) : (
                        <div className="flex flex-wrap gap-2">
                            {followersList.map((f) => (
                                <Badge key={f.id} variant="default">
                                    {getUserFullName(f)}
                                </Badge>
                            ))}
                        </div>
                    )}
                </CardBody>
            </Card>
        </PageWrapper>
    );
}


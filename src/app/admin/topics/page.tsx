"use client";


import { projectQueryKey } from "@/lib/query-keys";
import { FormEvent, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button, Card, CardBody, Input, Modal } from "@/components/ui";
import { topicsApi, type Topic, type TopicPayload } from "@/lib/api/topics.api";
import { toast } from "@/lib/toast";

function errorText(error: unknown) {
    return error instanceof Error ? error.message : "Request failed";
}

export default function TopicsPage() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [form, setForm] = useState({ name: "", description: "" });

    const topicsQuery = useQuery({
        queryKey: projectQueryKey(["topics"]),
        queryFn: async () => (await topicsApi.getAll()).data.items,
    });
    const topics = useMemo(
        () => (topicsQuery.data || []).filter((topic) =>
            `${topic.name} ${topic.description || ""}`.toLowerCase().includes(search.toLowerCase())
        ),
        [topicsQuery.data, search]
    );

    const saveMutation = useMutation({
        mutationFn: (payload: TopicPayload) =>
            editingTopic
                ? topicsApi.update(editingTopic.id, payload)
                : topicsApi.create(payload),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["topics"]) });
            toast.success(editingTopic ? "Topic updated" : "Topic created");
            setIsModalOpen(false);
        },
        onError: (error) => toast.error(errorText(error)),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: string) => topicsApi.delete(id),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: projectQueryKey(["topics"]) });
            toast.success("Topic deleted");
        },
        onError: (error) => toast.error(errorText(error)),
    });

    const openForm = (topic?: Topic) => {
        setEditingTopic(topic || null);
        setForm({
            name: topic?.name || "",
            description: topic?.description || "",
        });
        setIsModalOpen(true);
    };

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        saveMutation.mutate({
            name: form.name.trim(),
            description: form.description.trim() || undefined,
        });
    };

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Topics"
                description="Manage the learning topics available across the platform"
                icon={BookOpen}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Topics" },
                ]}
                actions={
                    <Button icon={Plus} onClick={() => openForm()}>
                        Add Topic
                    </Button>
                }
            />

            <Card>
                <CardBody>
                    <div className="max-w-md">
                        <Input
                            placeholder="Search topics..."
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            leftIcon={Search}
                            fullWidth
                        />
                    </div>
                </CardBody>
            </Card>

            <Card>
                {topicsQuery.isLoading ? (
                    <CardBody className="flex h-48 items-center justify-center">
                        <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                    </CardBody>
                ) : topicsQuery.error ? (
                    <CardBody className="text-sm text-red-600">
                        Unable to load topics: {errorText(topicsQuery.error)}
                    </CardBody>
                ) : topics.length === 0 ? (
                    <CardBody className="py-12 text-center text-sm text-slate-500">
                        No topics found.
                    </CardBody>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {topics.map((topic) => (
                            <div key={topic.id} className="flex items-start justify-between gap-4 p-5">
                                <div className="min-w-0">
                                    <h2 className="font-semibold text-slate-800">{topic.name}</h2>
                                    <p className="mt-1 whitespace-pre-wrap text-sm text-slate-500">
                                        {topic.description || "No description"}
                                    </p>
                                </div>
                                <div className="flex shrink-0 gap-1">
                                    <Button variant="ghost" size="sm" onClick={() => openForm(topic)}>
                                        <Pencil size={15} />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="text-red-600 hover:bg-red-50"
                                        disabled={deleteMutation.isPending}
                                        onClick={() => {
                                            if (window.confirm(`Delete "${topic.name}"?`)) {
                                                deleteMutation.mutate(topic.id);
                                            }
                                        }}
                                    >
                                        <Trash2 size={15} />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </Card>

            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingTopic ? "Edit topic" : "Create topic"}
            >
                <form onSubmit={submit} className="space-y-4">
                    <Input
                        label="Topic name"
                        value={form.name}
                        onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                        required
                        fullWidth
                    />
                    <div className="flex flex-col gap-1.5">
                        <label htmlFor="topic-description" className="text-sm font-medium text-slate-700">
                            Description
                        </label>
                        <textarea
                            id="topic-description"
                            value={form.description}
                            onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                            rows={4}
                            className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" isLoading={saveMutation.isPending} disabled={!form.name.trim()}>
                            {editingTopic ? "Save changes" : "Create topic"}
                        </Button>
                    </div>
                </form>
            </Modal>
        </PageWrapper>
    );
}

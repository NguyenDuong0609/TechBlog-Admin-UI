"use client";

import { useState } from "react";
import { Copy, Download, Image as ImageIcon, Loader2, Search, Trash2, Upload } from "lucide-react";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody, Input } from "@/components/ui";
import { mediaApi, type MediaRecord } from "@/lib/api/media.api";
import { toast } from "@/lib/toast";

export default function MediaLibraryPage() {
    const [uploading, setUploading] = useState(false);
    const [lookupId, setLookupId] = useState("");
    const [loadingLookup, setLoadingLookup] = useState(false);
    const [items, setItems] = useState<MediaRecord[]>([]);
    const [selectedDetail, setSelectedDetail] = useState<MediaRecord | null>(null);

    const handleUpload = async (file: File | undefined) => {
        if (!file) return;
        setUploading(true);
        try {
            const res = await mediaApi.upload(file);
            const record: MediaRecord = {
                id: res.data.id,
                url: res.data.url,
                key: res.data.key,
                filename: file.name,
                mimetype: file.type,
                size: file.size,
            };
            setItems((prev) => [record, ...prev.filter((i) => i.id !== record.id)]);
            setSelectedDetail(record);
            toast.success("File uploaded");
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Upload failed");
        } finally {
            setUploading(false);
        }
    };

    const handleLookup = async () => {
        if (!lookupId.trim()) return;
        setLoadingLookup(true);
        try {
            const res = await mediaApi.getById(lookupId.trim());
            setSelectedDetail(res.data);
            setItems((prev) => [res.data, ...prev.filter((i) => i.id !== res.data.id)]);
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Media not found");
        } finally {
            setLoadingLookup(false);
        }
    };

    const handleDownloadUrl = async (id: string) => {
        try {
            const res = await mediaApi.getDownloadUrl(id);
            if (res.data?.url) {
                window.open(res.data.url, "_blank", "noopener,noreferrer");
            }
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to get presigned URL");
        }
    };

    const handleDelete = async (id: string) => {
        try {
            await mediaApi.delete(id);
            setItems((prev) => prev.filter((i) => i.id !== id));
            if (selectedDetail?.id === id) setSelectedDetail(null);
            toast.success("File deleted");
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to delete file");
        }
    };

    return (
        <PageWrapper className="space-y-6">
            <PageHeader
                title="Media Library"
                description="Upload files to S3, inspect metadata, get presigned download URLs, and manage media"
                icon={ImageIcon}
                breadcrumbs={[
                    { label: "Admin", href: "/admin/dashboard" },
                    { label: "Media Library" },
                ]}
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardBody className="space-y-3">
                        <h2 className="text-sm font-semibold text-slate-800">Upload New File</h2>
                        <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 p-8 text-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/30 transition">
                            {uploading ? (
                                <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
                            ) : (
                                <Upload className="w-7 h-7 text-indigo-600" />
                            )}
                            <span className="text-sm font-medium text-slate-700">
                                {uploading ? "Uploading..." : "Click to select a file to upload"}
                            </span>
                            <input
                                type="file"
                                className="hidden"
                                disabled={uploading}
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    handleUpload(file);
                                    e.target.value = "";
                                }}
                            />
                        </label>
                    </CardBody>
                </Card>

                <Card>
                    <CardBody className="space-y-4">
                        <h2 className="text-sm font-semibold text-slate-800">Lookup Media by UUID</h2>
                        <div className="flex gap-2">
                            <Input
                                placeholder="Enter Media UUID..."
                                value={lookupId}
                                onChange={(e) => setLookupId(e.target.value)}
                                leftIcon={Search}
                                fullWidth
                            />
                            <Button onClick={handleLookup} isLoading={loadingLookup} disabled={!lookupId.trim()}>
                                Inspect
                            </Button>
                        </div>

                        {selectedDetail && (
                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono font-semibold text-slate-800">{selectedDetail.id}</span>
                                    {selectedDetail.mimetype && <Badge size="sm">{selectedDetail.mimetype}</Badge>}
                                </div>
                                {selectedDetail.key && (
                                    <p className="text-slate-500 break-all">Key: {selectedDetail.key}</p>
                                )}
                                {selectedDetail.url && (
                                    <p className="text-slate-600 break-all">URL: {selectedDetail.url}</p>
                                )}
                                <div className="flex flex-wrap gap-2 pt-2">
                                    {selectedDetail.url && (
                                        <Button
                                            size="sm"
                                            variant="secondary"
                                            icon={Copy}
                                            onClick={() => {
                                                navigator.clipboard.writeText(selectedDetail.url!);
                                                toast.success("URL copied");
                                            }}
                                        >
                                            Copy URL
                                        </Button>
                                    )}
                                    <Button
                                        size="sm"
                                        variant="secondary"
                                        icon={Download}
                                        onClick={() => handleDownloadUrl(selectedDetail.id)}
                                    >
                                        Presigned Download
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="danger"
                                        icon={Trash2}
                                        onClick={() => handleDelete(selectedDetail.id)}
                                    >
                                        Delete
                                    </Button>
                                </div>
                            </div>
                        )}
                    </CardBody>
                </Card>
            </div>

            {items.length > 0 && (
                <Card>
                    <CardBody className="space-y-3">
                        <h2 className="text-sm font-semibold text-slate-800">Session Uploads & Inspected Media</h2>
                        <div className="divide-y divide-slate-100">
                            {items.map((item) => (
                                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                                    <div className="min-w-0">
                                        <p className="font-medium text-slate-800 truncate">
                                            {item.filename || item.key || item.id}
                                        </p>
                                        <p className="text-xs font-mono text-slate-400">{item.id}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button size="sm" variant="ghost" onClick={() => setSelectedDetail(item)}>
                                            Inspect
                                        </Button>
                                        <Button size="sm" variant="ghost" onClick={() => handleDownloadUrl(item.id)}>
                                            <Download size={14} />
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="text-red-500 hover:bg-red-50"
                                            onClick={() => handleDelete(item.id)}
                                        >
                                            <Trash2 size={14} />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardBody>
                </Card>
            )}
        </PageWrapper>
    );
}


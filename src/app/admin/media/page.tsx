"use client";

import { useState } from "react";
import { Copy, Download, FileText, Image as ImageIcon, Loader2, Search, Trash2, Upload } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { scaleIn } from "@/motion/variants";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/common";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Badge, Button, Card, CardBody, Input } from "@/components/ui";
import { mediaApi, type MediaRecord } from "@/lib/api/media.api";
import { toast } from "@/lib/toast";

function formatFileSize(bytes?: number): string {
    if (!bytes || bytes <= 0) return "—";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isImageMedia(item: MediaRecord): boolean {
    if (item.mimetype?.startsWith("image/")) return true;
    if (item.url && /\.(png|jpe?g|gif|webp|svg|avif)(\?|$)/i.test(item.url)) return true;
    return false;
}

export default function MediaLibraryPage() {
    const [uploading, setUploading] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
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
                        <label
                            onDragOver={(e) => {
                                e.preventDefault();
                                setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={(e) => {
                                e.preventDefault();
                                setIsDragging(false);
                                const file = e.dataTransfer.files?.[0];
                                handleUpload(file);
                            }}
                            className={cn(
                                "flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-all duration-200",
                                isDragging
                                    ? "border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20"
                                    : "border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/30",
                            )}
                        >
                            {uploading ? (
                                <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
                            ) : (
                                <Upload className="w-7 h-7 text-indigo-600" />
                            )}
                            <span className="text-sm font-semibold text-slate-700">
                                {uploading
                                    ? "Uploading..."
                                    : isDragging
                                      ? "Drop file here to upload"
                                      : "Drag & drop a file here, or click to select"}
                            </span>
                            <span className="text-xs text-slate-400">
                                Supports images, PDFs, and documents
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
                    <CardBody className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-sm font-semibold text-slate-800">Session Uploads & Inspected Media</h2>
                            <Badge variant="default" size="sm" className="tabular-nums">
                                {items.length} files
                            </Badge>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            <AnimatePresence>
                                {items.map((item) => {
                                    const isImage = isImageMedia(item);
                                    return (
                                        <motion.div
                                            key={item.id}
                                            layout
                                            variants={scaleIn}
                                            initial="initial"
                                            animate="animate"
                                            exit="exit"
                                            className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col shadow-2xs hover:border-slate-300 transition-colors"
                                        >
                                            <div className="h-36 bg-slate-100 flex items-center justify-center overflow-hidden border-b border-slate-100">
                                                {isImage && item.url ? (
                                                    // eslint-disable-next-line @next/next/no-img-element
                                                    <img
                                                        src={item.url}
                                                        alt={item.filename || "Media preview"}
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex flex-col items-center gap-1.5 text-slate-400">
                                                        <FileText size={28} />
                                                        <span className="text-[10px] font-semibold uppercase">
                                                            {item.mimetype || "Document"}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                                                <div className="min-w-0">
                                                    <p className="text-xs font-bold text-slate-800 truncate">
                                                        {item.filename || item.key || item.id}
                                                    </p>
                                                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                                                        <span>{formatFileSize(item.size)}</span>
                                                        <span className="font-mono truncate max-w-[120px]">{item.id.slice(0, 8)}</span>
                                                    </div>
                                                </div>
                                                <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-100">
                                                    {item.url ? (
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            icon={Copy}
                                                            onClick={() => {
                                                                navigator.clipboard.writeText(item.url!);
                                                                toast.success("URL copied");
                                                            }}
                                                            className="h-7 px-2 text-xs"
                                                        >
                                                            Copy
                                                        </Button>
                                                    ) : (
                                                        <span />
                                                    )}
                                                    <div className="flex items-center gap-1">
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            title="Presigned Download"
                                                            onClick={() => handleDownloadUrl(item.id)}
                                                            className="h-7 px-2"
                                                        >
                                                            <Download size={14} />
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            title="Delete"
                                                            className="h-7 px-2 text-red-500 hover:bg-red-50"
                                                            onClick={() => handleDelete(item.id)}
                                                        >
                                                            <Trash2 size={14} />
                                                        </Button>
                                                    </div>
                                                </div>
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </AnimatePresence>
                        </div>
                    </CardBody>
                </Card>
            )}
        </PageWrapper>
    );
}

"use client";

import React, { useState, useCallback, useEffect, Suspense } from "react";
import { useDropzone } from "react-dropzone";
import {
    FileDown,
    FileUp,
    CheckCircle2,
    XCircle,
    AlertCircle,
    FileSpreadsheet,
    ArrowRight,
    Download,
    Info,
    Check,
    X,
    Loader2,
    Shield
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function BulkOpsContent() {
    const searchParams = useSearchParams();
    const orgId = searchParams.get("orgId");
    const userRole = searchParams.get("role");
    const isSuperAdmin = userRole === "SUPER_ADMIN";

    const [hasMounted, setHasMounted] = useState(false);
    useEffect(() => {
        setHasMounted(true);
    }, []);

    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [previewData, setPreviewData] = useState<any[] | null>(null);
    const [isCommitting, setIsCommitting] = useState(false);
    const [commitResults, setCommitResults] = useState<any[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [ignoreDuplicates, setIgnoreDuplicates] = useState(false);
    const [uploadHistory, setUploadHistory] = useState<any[]>([]);

    // Fetch upload history on mount
    useEffect(() => {
        if (orgId) {
            fetchUploadHistory();
        }
    }, [orgId]);

    const fetchUploadHistory = async () => {
        try {
            const res = await fetch(`/api/catalog/upload?action=history&orgId=${orgId}`);
            if (!res.ok) {
                console.error('Failed to fetch history:', res.status);
                return;
            }
            const text = await res.text();
            if (!text) {
                setUploadHistory([]);
                return;
            }
            const result = JSON.parse(text);
            if (result.success) {
                setUploadHistory(result.data || []);
            }
        } catch (e) {
            console.error('Failed to fetch upload history', e);
            setUploadHistory([]);
        }
    };

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        const file = acceptedFiles[0];
        if (!file) return;

        setIsUploading(true);
        setError(null);
        setUploadProgress(20);

        try {
            const formData = new FormData();
            formData.append("file", file);

            const res = await fetch(`/api/catalog/upload?action=parse&orgId=${orgId}`, {
                method: "POST",
                body: formData
            });

            setUploadProgress(60);
            const result = await res.json();

            if (result.success) {
                setPreviewData(result.data);
                setUploadProgress(100);
            } else {
                setError(result.error || "Failed to parse file");
            }
        } catch (err: any) {
            setError(err.message || "An error occurred during upload");
        } finally {
            setIsUploading(false);
        }
    }, [orgId]);

    const handleCommit = async () => {
        if (!previewData) return;
        setIsCommitting(true);
        setError(null);

        try {
            const finalData = ignoreDuplicates ? previewData.filter(i => !i.isDuplicate) : previewData;

            if (finalData.length === 0) {
                setError("No items to upload. All items are duplicates and 'Ignore Duplicates' is on.");
                setIsCommitting(false);
                return;
            }

            const res = await fetch(`/api/catalog/upload?action=commit&orgId=${orgId}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ items: finalData, orgId })
            });

            const result = await res.json();
            if (result.success) {
                setCommitResults(result.results);
                setPreviewData(null);
                fetchUploadHistory(); // Refresh history after successful upload
            } else {
                setError(result.error || "Failed to commit changes");
            }
        } catch (err: any) {
            setError(err.message || "An error occurred during commitment");
        } finally {
            setIsCommitting(false);
        }
    };

    const handleDownloadTemplate = () => {
        window.open("/api/catalog/template", "_blank");
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
        },
        multiple: false
    });

    if (!hasMounted) {
        return (
            <div className="flex h-[60vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-7xl space-y-12 pb-20" suppressHydrationWarning>
            <div className="text-center">
                <h1 className="font-heading text-4xl font-bold tracking-tight text-white">Bulk Catalog Management</h1>
                <p className="mt-2 text-white/40 text-balance lg:px-64">
                    {isSuperAdmin
                        ? "Platform Administration Mode: Catalog updates are reserved for Organization Administrators. You have view-only access to historical activity."
                        : "Download the master template, fill in your material details, and upload to update your organization's catalog."}
                </p>
            </div>

            {isSuperAdmin ? (
                <div className="mx-auto max-w-4xl glass-panel p-12 rounded-[3rem] text-center border-brand-500/20 bg-brand-500/5">
                    <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-brand-500/10 text-brand-400 mx-auto mb-6">
                        <Shield className="h-10 w-10" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-4 italic uppercase tracking-tight">Super Admin Restricted Access</h2>
                    <p className="text-sm text-white/40 mb-8 max-w-md mx-auto leading-relaxed">
                        To maintain data integrity and tenant autonomy, Super Admins are restricted from performing bulk material uploads.
                        Please contact the Organization Administrator for transactional changes.
                    </p>
                    <Link
                        href={`/admin?orgId=${orgId}&role=SUPER_ADMIN`}
                        className="inline-flex items-center gap-2 rounded-2xl bg-white/5 px-8 py-4 text-sm font-bold text-white hover:bg-white/10 transition-all font-mono uppercase tracking-widest"
                    >
                        Return to Admin Console
                    </Link>
                </div>
            ) : !previewData && !commitResults && (
                <div className="grid grid-cols-1 gap-8 md:grid-cols-2 max-w-5xl mx-auto">
                    {/* Step 1: Download */}
                    <div className="glass-panel flex flex-col items-center p-8 text-center rounded-3xl group transition-all hover:bg-white/[0.04]">
                        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-brand-500/10 text-brand-400 shadow-inner group-hover:scale-110 transition-transform">
                            <FileDown size={40} />
                        </div>
                        <h2 className="mb-2 text-xl font-bold text-white">1. Download Template</h2>
                        <p className="mb-8 text-sm text-white/40 px-4">
                            Get the master Excel template with all required headers for catalog management.
                        </p>
                        <button
                            onClick={handleDownloadTemplate}
                            className="mt-auto flex w-full items-center justify-center gap-2 rounded-2xl bg-white/5 py-4 text-sm font-bold text-white transition-all hover:bg-white/10"
                        >
                            <Download size={18} />
                            <span>Download Master Template</span>
                        </button>
                    </div>

                    {/* Step 2: Upload */}
                    <div className="glass-panel flex flex-col p-8 rounded-3xl group transition-all hover:bg-white/[0.04]">
                        <div className="mb-6 self-center flex h-20 w-20 items-center justify-center rounded-3xl bg-green-500/10 text-green-400 shadow-inner group-hover:scale-110 transition-transform">
                            <FileUp size={40} />
                        </div>
                        <h2 className="mb-2 text-center text-xl font-bold text-white">2. Upload Filled Template</h2>
                        <p className="mb-6 text-center text-sm text-white/40 px-4">
                            Drop your filled Excel here to preview and verify catalog items.
                        </p>

                        <div
                            {...getRootProps()}
                            className={cn(
                                "relative flex flex-1 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-allMin-h-[200px]",
                                isDragActive ? "border-brand-500 bg-brand-500/5" : "border-white/10 bg-black/20 hover:border-white/20"
                            )}
                        >
                            <input {...getInputProps()} />
                            <div className="flex flex-col items-center gap-2 p-10">
                                <FileSpreadsheet className={cn("h-10 w-10", isDragActive ? "text-brand-400" : "text-white/20")} />
                                <span className="text-xs font-medium text-white/40">{isDragActive ? "Release to start" : "Click or drag file here"}</span>
                                <span className="text-[10px] uppercase tracking-widest text-white/20">Supports .XLSX</span>
                            </div>

                            {isUploading && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-black/80 backdrop-blur-sm">
                                    <div className="h-2 w-48 rounded-full bg-white/10 overflow-hidden">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${uploadProgress}%` }}
                                            className="h-full bg-brand-500"
                                        />
                                    </div>
                                    <span className="mt-4 text-[10px] font-bold uppercase tracking-widest text-white animate-pulse">Parsing File {uploadProgress}%</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Error Message */}
            {error && (
                <div className="mx-auto max-w-4xl p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center gap-3">
                    <AlertCircle size={20} />
                    <span className="text-sm font-medium">{error}</span>
                    <button onClick={() => setError(null)} className="ml-auto text-white/40 hover:text-white"><X size={16} /></button>
                </div>
            )}

            {/* Preview Section */}
            <AnimatePresence>
                {previewData && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="glass-panel overflow-hidden rounded-3xl"
                    >
                        <div className="flex items-center justify-between border-b border-white/5 bg-white/[0.02] p-6">
                            <div className="flex items-center gap-4">
                                <div className="h-10 w-10 rounded-xl bg-brand-500/10 flex items-center justify-center text-brand-400">
                                    <FileSpreadsheet size={20} />
                                </div>
                                <div>
                                    <h3 className="font-heading font-semibold text-white">Data Preview & Verification</h3>
                                    <p className="text-xs text-white/40">{previewData.length} items found in template</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                {previewData.some(i => i.isDuplicate) && (
                                    <button
                                        onClick={() => setIgnoreDuplicates(!ignoreDuplicates)}
                                        className={cn(
                                            "px-4 py-2.5 rounded-xl border transition-all text-xs font-bold",
                                            ignoreDuplicates
                                                ? "bg-orange-500/10 border-orange-500/50 text-orange-400"
                                                : "border-white/10 text-white/40 hover:text-white"
                                        )}
                                    >
                                        {ignoreDuplicates ? "Ignoring Duplicates" : "Ignore Duplicates"}
                                    </button>
                                )}
                                <button
                                    onClick={() => setPreviewData(null)}
                                    className="px-6 py-2.5 rounded-xl border border-white/10 text-xs font-bold text-white/60 hover:text-white hover:bg-white/5"
                                >
                                    Cancel & Reload
                                </button>
                                <button
                                    onClick={handleCommit}
                                    disabled={isCommitting}
                                    className="flex items-center gap-2 px-8 py-2.5 rounded-xl bg-brand-500 text-xs font-bold text-white hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
                                >
                                    {isCommitting ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                                    <span>{isCommitting ? "Committing..." : "Approve & Upload"}</span>
                                </button>
                            </div>
                        </div>
                        <div className="overflow-x-auto max-h-[600px] custom-scrollbar">
                            <table className="w-full text-left min-w-[1800px]">
                                <thead className="sticky top-0 bg-black/80 backdrop-blur-md z-10">
                                    <tr className="border-b border-white/5 text-[10px] uppercase tracking-widest text-white/30">
                                        <th className="px-4 py-4 font-bold whitespace-nowrap">Material Code</th>
                                        <th className="px-4 py-4 font-bold whitespace-nowrap">Description</th>
                                        <th className="px-4 py-4 font-bold whitespace-nowrap">Category</th>
                                        <th className="px-4 py-4 font-bold whitespace-nowrap">Sub Category</th>
                                        <th className="px-4 py-4 font-bold whitespace-nowrap">UOM</th>
                                        <th className="px-4 py-4 font-bold whitespace-nowrap">Currency</th>
                                        <th className="px-4 py-4 font-bold whitespace-nowrap">Price</th>
                                        <th className="px-4 py-4 font-bold whitespace-nowrap">MOQ</th>
                                        <th className="px-4 py-4 font-bold whitespace-nowrap">AAC</th>
                                        <th className="px-4 py-4 font-bold whitespace-nowrap">Reorder Qty</th>
                                        <th className="px-4 py-4 font-bold whitespace-nowrap">Reorder Point</th>
                                        <th className="px-4 py-4 font-bold whitespace-nowrap">Lead Time</th>
                                        <th className="px-4 py-4 font-bold whitespace-nowrap">Manufacturer</th>
                                        <th className="px-4 py-4 font-bold whitespace-nowrap">Remarks</th>
                                        <th className="px-4 py-4 font-bold whitespace-nowrap">Org.Specific</th>
                                        <th className="px-4 py-4 font-bold whitespace-nowrap">Site Code</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {previewData.map((item, i) => (
                                        <tr key={i} className={cn(
                                            "text-sm transition-colors",
                                            item.isDuplicate && !ignoreDuplicates ? "bg-orange-500/5 text-orange-200/60" : "hover:bg-white/[0.02]",
                                            item.isDuplicate && ignoreDuplicates ? "opacity-30 grayscale pointer-events-none" : ""
                                        )}>
                                            <td className="px-4 py-4 font-medium flex items-center gap-2 whitespace-nowrap">
                                                {item.isDuplicate && <AlertCircle size={12} className="text-orange-400" />}
                                                <span className={item.isDuplicate ? "text-orange-400" : "text-white"}>{item.materialCode}</span>
                                            </td>
                                            <td className="px-4 py-4 text-white/60 max-w-[200px] truncate" title={item.description}>{item.description}</td>
                                            <td className="px-4 py-4 text-xs uppercase text-white/40 whitespace-nowrap">{item.category}</td>
                                            <td className="px-4 py-4 text-xs text-white/40 whitespace-nowrap">{item.subCategory || "-"}</td>
                                            <td className="px-4 py-4 text-white/40 font-bold whitespace-nowrap">{item.uom}</td>
                                            <td className="px-4 py-4 text-white/40 whitespace-nowrap">{item.currency || "INR"}</td>
                                            <td className="px-4 py-4 text-white whitespace-nowrap">{item.unitPrice}</td>
                                            <td className="px-4 py-4 text-white/40 whitespace-nowrap">{item.moq}</td>
                                            <td className="px-4 py-4 text-white/40 whitespace-nowrap">{item.aac || "-"}</td>
                                            <td className="px-4 py-4 text-white/40 whitespace-nowrap">{item.reorderLevel || "-"}</td>
                                            <td className="px-4 py-4 text-white/40 whitespace-nowrap">{item.reorderPoint || "-"}</td>
                                            <td className="px-4 py-4 text-white/40 whitespace-nowrap">{item.leadTime ? `${item.leadTime} days` : "-"}</td>
                                            <td className="px-4 py-4 text-white/40 whitespace-nowrap max-w-[120px] truncate" title={item.manufacturer}>{item.manufacturer || "-"}</td>
                                            <td className="px-4 py-4 text-white/30 text-xs max-w-[150px] truncate" title={item.remarks}>{item.remarks || "-"}</td>
                                            <td className="px-4 py-4 whitespace-nowrap">
                                                <span className={cn(
                                                    "px-2 py-0.5 rounded-full text-[9px] font-bold uppercase",
                                                    item.isOrgSpecific ? "bg-green-500/10 text-green-400" : "bg-blue-500/10 text-blue-400"
                                                )}>
                                                    {item.isOrgSpecific ? "YES" : "NO"}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4 text-xs font-mono text-white/40 whitespace-nowrap">{item.siteCode || "-"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Results View */}
            <AnimatePresence>
                {commitResults && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="glass-panel overflow-hidden rounded-3xl max-w-4xl mx-auto"
                    >
                        <div className="flex items-center justify-between border-b border-white/5 bg-green-500/5 p-6 py-4 text-green-400">
                            <div className="flex items-center gap-3">
                                <CheckCircle2 size={24} />
                                <div>
                                    <h3 className="font-heading font-semibold">Bulk Upload Complete</h3>
                                    <p className="text-xs text-green-400/60">Successfully processed {commitResults.length} records</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setCommitResults(null)}
                                className="px-4 py-2 rounded-xl bg-green-500/10 text-xs font-bold uppercase tracking-widest hover:bg-green-500/20"
                            >
                                Done
                            </button>
                        </div>
                        <div className="p-6">
                            <div className="space-y-3 max-h-[400px] overflow-y-auto custom-scrollbar">
                                {commitResults.map((res, i) => (
                                    <div key={i} className={cn(
                                        "flex items-center gap-4 rounded-xl p-4 border",
                                        res.success ? "bg-green-500/5 border-green-500/5" : "bg-red-500/5 border-red-500/5"
                                    )}>
                                        <div className="flex flex-col">
                                            <span className={cn("text-xs font-bold", res.success ? "text-green-400" : "text-red-400")}>
                                                {res.materialCode}
                                            </span>
                                        </div>
                                        <div className="h-6 w-px bg-white/5" />
                                        <span className="text-sm text-white/60">{res.success ? "Successfully updated" : res.error}</span>
                                        {res.success ? <Check size={16} className="ml-auto text-green-400" /> : <X size={16} className="ml-auto text-red-400" />}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* History - Keep as is but maybe enhance later */}
            <div className="space-y-4 max-w-5xl mx-auto">
                <h3 className="text-sm font-bold uppercase tracking-widest text-white/30 px-6">Recent Bulk Activity</h3>
                <div className="glass-panel overflow-hidden rounded-3xl">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-white/5 text-[10px] uppercase tracking-widest text-white/30">
                                <th className="px-6 py-4 font-bold">Action</th>
                                <th className="px-6 py-4 font-bold">Items</th>
                                <th className="px-6 py-4 font-bold">Date</th>
                                <th className="px-6 py-4 font-bold">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {uploadHistory.length === 0 ? (
                                <tr className="text-sm">
                                    <td colSpan={4} className="px-6 py-8 text-center text-white/30 text-sm">
                                        No bulk upload activity yet
                                    </td>
                                </tr>
                            ) : (
                                uploadHistory.map((h, i) => (
                                    <tr key={i} className="text-sm">
                                        <td className="px-6 py-4 text-white font-medium">{h.action_type || 'Catalog Update'}</td>
                                        <td className="px-6 py-4 text-white/40">{h.item_count} Materials</td>
                                        <td className="px-6 py-4 text-white/40">{new Date(h.created_at).toLocaleString()}</td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <div className={cn("h-1.5 w-1.5 rounded-full", h.status === 'success' ? 'bg-green-500' : 'bg-red-500')} />
                                                <span className={cn("text-xs font-bold uppercase tracking-widest", h.status === 'success' ? 'text-green-400' : 'text-red-400')}>
                                                    {h.status}
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default function BulkOpsPage() {
    return (
        <Suspense fallback={
            <div className="flex h-[60vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
            </div>
        }>
            <BulkOpsContent />
        </Suspense>
    );
}

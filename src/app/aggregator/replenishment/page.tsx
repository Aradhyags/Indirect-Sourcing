"use client";

import React, { useState } from "react";
import {
    RefreshCcw,
    ChevronRight,
    CheckCircle2,
    XCircle,
    UserCheck,
    AlertCircle,
    History,
    Activity,
    Zap,
    Building2,
    Clock,
    Send,
    FileCheck,
    Truck
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

import { query } from "@/lib/db";
import { sendEmail, generatePOTemplate } from "@/lib/mail";

// Status badge component for clear visual distinction
function StatusBadge({ status }: { status: string }) {
    const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
        'PR_PENDING_APPROVAL': {
            label: 'PR Pending Approval',
            color: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
            icon: <Clock size={12} />
        },
        'PENDING': {
            label: 'Approved - Ready to Release',
            color: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
            icon: <FileCheck size={12} />
        },
        'SENT': {
            label: 'PO Sent to Vendor',
            color: 'bg-green-500/20 text-green-400 border-green-500/30',
            icon: <Send size={12} />
        },
        'SHIPPED': {
            label: 'Shipped',
            color: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
            icon: <Truck size={12} />
        },
        'RECEIVED': {
            label: 'Goods Received',
            color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
            icon: <CheckCircle2 size={12} />
        },
        'CANCELLED': {
            label: 'Cancelled',
            color: 'bg-red-500/20 text-red-400 border-red-500/30',
            icon: <XCircle size={12} />
        }
    };

    const config = statusConfig[status] || {
        label: status,
        color: 'bg-white/10 text-white/60 border-white/20',
        icon: null
    };

    return (
        <span className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider border",
            config.color
        )}>
            {config.icon}
            {config.label}
        </span>
    );
}

// Timeline component to show order progression
function OrderTimeline({ order }: { order: any }) {
    const formatDate = (date: string | null) => {
        if (!date) return null;
        return new Date(date).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const steps = [
        { label: 'Created', date: order.created_at, icon: <Clock size={14} />, completed: true },
        { label: 'Approved', date: order.approved_at, icon: <FileCheck size={14} />, completed: !!order.approved_at || order.status !== 'PR_PENDING_APPROVAL' },
        { label: 'Sent to Vendor', date: order.acknowledged_at, icon: <Send size={14} />, completed: order.status === 'SENT' || order.status === 'SHIPPED' || order.status === 'RECEIVED' },
        { label: 'Shipped', date: order.ship_date, icon: <Truck size={14} />, completed: order.status === 'SHIPPED' || order.status === 'RECEIVED' },
    ];

    return (
        <div className="flex items-center gap-1 text-[10px]">
            {steps.map((step, i) => (
                <React.Fragment key={step.label}>
                    <div className={cn(
                        "flex items-center gap-1 rounded-lg px-2 py-1",
                        step.completed ? "bg-white/5 text-white/60" : "bg-transparent text-white/20"
                    )}>
                        <span className={step.completed ? "text-brand-400" : "text-white/20"}>{step.icon}</span>
                        <span className="font-medium">{step.label}</span>
                        {step.date && <span className="text-white/30 ml-1">{formatDate(step.date)}</span>}
                    </div>
                    {i < steps.length - 1 && (
                        <ChevronRight size={12} className={step.completed ? "text-brand-400/50" : "text-white/10"} />
                    )}
                </React.Fragment>
            ))}
        </div>
    );
}

export default function ReplenishmentPage() {
    const [mounted, setMounted] = useState(false);
    const [activeTab, setActiveTab] = useState("pr_pending");
    const [proposals, setProposals] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isReleasing, setIsReleasing] = useState<string | null>(null);
    const [isApproving, setIsApproving] = useState<string | null>(null);
    const [counts, setCounts] = useState({ pr_pending: 0, approved: 0, sent: 0 });

    React.useEffect(() => {
        setMounted(true);
    }, []);

    const fetchCounts = async () => {
        // Get counts for each tab
        const prRes = await query<any>(`SELECT COUNT(*) as count FROM purchase_orders WHERE status = 'PR_PENDING_APPROVAL'`);
        const approvedRes = await query<any>(`SELECT COUNT(*) as count FROM purchase_orders WHERE status = 'PENDING'`);
        const sentRes = await query<any>(`SELECT COUNT(*) as count FROM purchase_orders WHERE status = 'SENT'`);

        setCounts({
            pr_pending: prRes.data?.[0]?.count || 0,
            approved: approvedRes.data?.[0]?.count || 0,
            sent: sentRes.data?.[0]?.count || 0
        });
    };

    const fetchProposals = async (tab: string = activeTab) => {
        setIsLoading(true);

        let statusFilter = "";
        switch (tab) {
            case 'pr_pending':
                statusFilter = "po.status = 'PR_PENDING_APPROVAL'";
                break;
            case 'approved':
                statusFilter = "po.status = 'PENDING'";
                break;
            case 'sent':
                statusFilter = "po.status = 'SENT'";
                break;
            case 'all':
                statusFilter = "po.status IN ('PR_PENDING_APPROVAL', 'PENDING', 'SENT', 'SHIPPED', 'RECEIVED')";
                break;
        }

        const res = await query<any>(`
            SELECT DISTINCT ON (po.id)
                po.*, 
                p.description as product_name,
                p.material_code,
                p.base_price as unit_price,
                p.preferred_supplier_id,
                COALESCE(s.name, ps.name) as vendor_name, 
                COALESCE(s.email, ps.email) as vendor_email,
                COALESCE(s.id, ps.id) as effective_vendor_id,
                e.name as entity_name,
                o.name as org_name,
                CASE WHEN vc.id IS NOT NULL THEN true ELSE false END as has_contract,
                cli.contracted_price,
                vc.contract_number
            FROM purchase_orders po
            LEFT JOIN products p ON po.product_id = p.id
            LEFT JOIN suppliers s ON po.supplier_id = s.id
            LEFT JOIN suppliers ps ON p.preferred_supplier_id = ps.id
            LEFT JOIN entities e ON po.requesting_entity_id = e.id
            LEFT JOIN organizations o ON po.org_id = o.id
            LEFT JOIN vendor_contracts vc ON vc.vendor_id = COALESCE(s.id, ps.id) 
                AND vc.status = 'ACTIVE'
                AND vc.start_date <= CURRENT_DATE
                AND vc.end_date >= CURRENT_DATE
            LEFT JOIN contract_line_items cli ON cli.contract_id = vc.id AND cli.product_id = p.id
            WHERE ${statusFilter}
            ORDER BY po.id, po.created_at DESC
        `);
        if (res.success) {
            setProposals(res.data || []);
        }
        setIsLoading(false);
        await fetchCounts();
    };

    React.useEffect(() => {
        if (mounted) {
            fetchProposals(activeTab);
        }
    }, [activeTab, mounted]);

    const handleApprove = async (po: any) => {
        setIsApproving(po.id);

        // Generate PO Number
        const year = new Date().getFullYear();
        const poNumberRes = await query<any>(`SELECT COUNT(*) as count FROM purchase_orders WHERE po_number IS NOT NULL AND po_number LIKE 'PO-${year}-%'`);
        const nextNum = (poNumberRes.data?.[0]?.count || 0) + 1;
        const poNumber = `PO-${year}-${String(nextNum).padStart(5, '0')}`;

        // Update status to PENDING (approved, ready for release)
        await query(`
            UPDATE purchase_orders 
            SET status = 'PENDING', 
                approved_at = NOW(),
                po_number = '${poNumber}'
            WHERE id = '${po.id}'
        `);

        await fetchProposals(activeTab);
        setIsApproving(null);
    };

    const handleRelease = async (po: any) => {
        // Validate vendor mapping
        if (!po.vendor_name && !po.effective_vendor_id && !po.preferred_supplier_id) {
            alert("⚠️ Cannot release PO: No vendor mapped to this material.\n\nPlease go to Aggregator → Material Mapping to assign a vendor first.");
            return;
        }

        const vendorId = po.effective_vendor_id || po.preferred_supplier_id;

        // Validate active contract exists for this vendor and product
        const contractCheck = await query<any>(`
            SELECT vc.id, vc.contract_number, cli.contracted_price
            FROM vendor_contracts vc
            JOIN contract_line_items cli ON cli.contract_id = vc.id
            WHERE vc.vendor_id = '${vendorId}'
              AND vc.status = 'ACTIVE'
              AND cli.product_id = '${po.product_id}'
              AND (vc.end_date IS NULL OR vc.end_date >= CURRENT_DATE)
            LIMIT 1
        `);

        if (!contractCheck.success || !contractCheck.data || contractCheck.data.length === 0) {
            alert("⚠️ Cannot release PO: No active contract found for this vendor and product.\n\nPlease go to Aggregator → Contracts to create and activate a contract first.");
            setIsReleasing(null);
            return;
        }

        const contract = contractCheck.data[0];

        setIsReleasing(po.id);

        // Generate PO number: PO-YYYY-NNNNNNN (7 digits)
        const year = new Date().getFullYear();
        const countRes = await query<any>(`SELECT COUNT(*) as count FROM purchase_orders WHERE po_number LIKE 'PO-${year}-%'`);
        const count = parseInt(countRes.data?.[0]?.count || "0") + 1;
        const poNumber = `PO-${year}-${String(count).padStart(7, "0")}`;

        // Use contract price if available, otherwise base price
        const effectivePrice = contract.contracted_price || po.contracted_price || po.unit_price || 0;
        const totalValue = effectivePrice * po.ordered_quantity;

        // 1. Generate Mail Content
        const html = generatePOTemplate({
            id: poNumber,
            vendorName: po.vendor_name || "Vendor",
            entityName: po.entity_name || "Factory Site",
            totalValue: `₹${Number(totalValue).toLocaleString()}`,
            contractNumber: contract.contract_number || null,
            items: [
                {
                    name: po.product_name || "Material",
                    sku: po.material_code || po.id.substring(0, 8).toUpperCase(),
                    qty: `${po.ordered_quantity} units`,
                    price: `₹${Number(totalValue).toLocaleString()}`
                }
            ]
        });

        // 2. Send Email
        const mailRes = await sendEmail({
            to: po.vendor_email || "procurement@aradhya.gs",
            subject: `PURCHASE ORDER: ${poNumber} - ${po.org_name}`,
            html
        });

        if (mailRes.success) {
            // 3. Update DB - set supplier_id, total_value, and PO number
            await query(`
                UPDATE purchase_orders 
                SET status = 'SENT', 
                    vendor_status = 'SENT', 
                    acknowledged_at = NOW(),
                    supplier_id = '${vendorId}',
                    total_value = ${totalValue},
                    po_number = '${poNumber}'
                WHERE id = '${po.id}'
            `);

            // 4. Update contract utilized value
            await query(`
                UPDATE vendor_contracts 
                SET utilized_value = utilized_value + ${totalValue}
                WHERE id = '${contract.id}'
            `);

            await fetchProposals(activeTab);
        } else {
            alert("Failed to send PO: " + (mailRes.error || "Mail service error"));
        }

        setIsReleasing(null);
    };

    const handleDeny = async (po: any) => {
        if (!confirm("Are you sure you want to cancel this requisition?")) return;

        await query(`UPDATE purchase_orders SET status = 'CANCELLED' WHERE id = '${po.id}'`);
        await fetchProposals(activeTab);
    };

    if (!mounted) return <div className="min-h-screen bg-[#0a0a0a]" />; // Simple placeholder to avoid mismatch

    const tabs = [
        { id: 'pr_pending', label: 'PR Pending Approval', count: counts.pr_pending, color: 'amber' },
        { id: 'approved', label: 'Approved - Ready', count: counts.approved, color: 'blue' },
        { id: 'sent', label: 'Sent to Vendor', count: counts.sent, color: 'green' },
        { id: 'all', label: 'All Orders', count: null, color: 'white' }
    ];

    return (
        <div className="space-y-8 pb-20">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="font-heading text-3xl font-bold tracking-tight text-white">Replenishment Engine</h1>
                    <p className="text-white/40">PR Approval → PO Release → Vendor Dispatch</p>
                </div>
                <button
                    onClick={() => fetchProposals(activeTab)}
                    className="flex items-center gap-2 rounded-xl bg-white/5 border border-white/10 px-4 py-2 text-sm text-white/60 hover:bg-white/10 transition-colors"
                >
                    <RefreshCcw size={16} />
                    Refresh
                </button>
            </div>

            {/* Status Tabs */}
            <div className="flex flex-wrap items-center gap-2 p-1 rounded-2xl bg-white/5 border border-white/10">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        suppressHydrationWarning
                        onClick={() => setActiveTab(tab.id)}
                        className={cn(
                            "rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-widest transition-all flex items-center gap-2",
                            activeTab === tab.id
                                ? tab.color === 'amber' ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                                    : tab.color === 'blue' ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                                        : tab.color === 'green' ? "bg-green-500/20 text-green-400 border border-green-500/30"
                                            : "bg-white/10 text-white border border-white/20"
                                : "text-white/40 hover:text-white/60 border border-transparent"
                        )}
                    >
                        {tab.label}
                        {tab.count !== null && (
                            <span className={cn(
                                "rounded-full px-2 py-0.5 text-[10px] font-bold",
                                activeTab === tab.id ? "bg-white/10" : "bg-white/5"
                            )}>
                                {tab.count}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
                {/* Left: Proposal List */}
                <div className="lg:col-span-3 space-y-4">
                    <AnimatePresence>
                        {proposals.map((prop, i) => (
                            <motion.div
                                key={prop.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: i * 0.05 }}
                                className="glass-panel overflow-hidden rounded-3xl group"
                            >
                                <div className="flex flex-col">
                                    {/* Header with status badge */}
                                    <div className="flex items-center justify-between p-4 border-b border-white/5 bg-white/[0.02]">
                                        <div className="flex items-center gap-3">
                                            <StatusBadge status={prop.status} />
                                            <span className="text-xs font-mono text-white/30">
                                                {prop.po_number || `PR-${prop.id.substring(0, 8).toUpperCase()}`}
                                            </span>
                                        </div>
                                        <OrderTimeline order={prop} />
                                    </div>

                                    {/* Main content */}
                                    <div className="flex flex-col md:flex-row md:items-stretch">
                                        <div className="flex-1 p-6 space-y-4">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/5 text-white/40">
                                                        <Building2 size={14} />
                                                    </div>
                                                    <span className="text-xs font-bold text-white/80">{prop.entity_name}</span>
                                                </div>
                                                <div className={cn(
                                                    "rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider",
                                                    Number(prop.total_value) > 10000 ? "bg-red-500/20 text-red-400" :
                                                        Number(prop.total_value) > 5000 ? "bg-orange-500/20 text-orange-400" :
                                                            "bg-blue-500/20 text-blue-400"
                                                )}>
                                                    {Number(prop.total_value) > 10000 ? "Critical" : "Urgent"} Priority
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                <div className="flex items-center gap-4">
                                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 text-white/40">
                                                        <Zap size={24} />
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-bold text-white leading-none mb-1">{prop.product_name || 'Material'}</span>
                                                        <span className="text-xs text-white/30">{prop.material_code || prop.id.substring(0, 8).toUpperCase()} • {prop.vendor_name || 'No Vendor'} • Qty: {prop.ordered_quantity}</span>
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-2 gap-4 rounded-2xl bg-white/[0.02] p-4 border border-white/5">
                                                    <div className="flex flex-col">
                                                        <span className="text-[9px] uppercase tracking-widest text-white/20">Bill-To</span>
                                                        <span className="text-[11px] font-bold text-white/60">{prop.org_name}</span>
                                                    </div>
                                                    <div className="flex flex-col text-right">
                                                        <span className="text-[9px] uppercase tracking-widest text-white/20">Ship-To</span>
                                                        <span className="text-[11px] font-bold text-white/60">{prop.entity_name}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Action buttons based on status */}
                                        <div className="flex shrink-0 border-t border-white/5 md:border-l md:border-t-0">
                                            <div className="flex flex-col items-center justify-center px-6 border-r border-white/5 bg-white/[0.02]">
                                                <span className="text-[10px] uppercase tracking-widest text-white/30 mb-1">Total</span>
                                                <span className="text-lg font-bold text-brand-400">₹{Number(prop.total_value || prop.unit_price * prop.ordered_quantity || 0).toLocaleString()}</span>
                                            </div>

                                            {prop.status === 'PR_PENDING_APPROVAL' && (
                                                <>
                                                    <button
                                                        disabled={isApproving === prop.id}
                                                        onClick={() => handleApprove(prop)}
                                                        className="flex h-full w-20 flex-col items-center justify-center gap-1 bg-blue-500/5 text-blue-400 transition-colors hover:bg-blue-500/20 py-6 disabled:opacity-50"
                                                    >
                                                        <FileCheck size={24} className={isApproving === prop.id ? "animate-pulse" : ""} />
                                                        <span className="text-[10px] font-bold uppercase tracking-widest font-heading">
                                                            {isApproving === prop.id ? "..." : "Approve"}
                                                        </span>
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeny(prop)}
                                                        className="flex h-full w-20 flex-col items-center justify-center gap-1 bg-red-500/5 text-red-400 transition-colors hover:bg-red-500/20 py-6"
                                                    >
                                                        <XCircle size={24} />
                                                        <span className="text-[10px] font-bold uppercase tracking-widest font-heading">Deny</span>
                                                    </button>
                                                </>
                                            )}

                                            {prop.status === 'PENDING' && (
                                                <>
                                                    <button
                                                        disabled={isReleasing === prop.id}
                                                        onClick={() => handleRelease(prop)}
                                                        className="flex h-full w-20 flex-col items-center justify-center gap-1 bg-green-500/5 text-green-400 transition-colors hover:bg-green-500/20 py-6 disabled:opacity-50"
                                                    >
                                                        <Send size={24} className={isReleasing === prop.id ? "animate-spin" : ""} />
                                                        <span className="text-[10px] font-bold uppercase tracking-widest font-heading">
                                                            {isReleasing === prop.id ? "..." : "Release"}
                                                        </span>
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeny(prop)}
                                                        className="flex h-full w-20 flex-col items-center justify-center gap-1 bg-red-500/5 text-red-400 transition-colors hover:bg-red-500/20 py-6"
                                                    >
                                                        <XCircle size={24} />
                                                        <span className="text-[10px] font-bold uppercase tracking-widest font-heading">Cancel</span>
                                                    </button>
                                                </>
                                            )}

                                            {prop.status === 'SENT' && (
                                                <div className="flex h-full w-40 flex-col items-center justify-center gap-1 bg-green-500/5 text-green-400 py-6">
                                                    <CheckCircle2 size={24} />
                                                    <span className="text-[10px] font-bold uppercase tracking-widest font-heading text-center">
                                                        Dispatched
                                                    </span>
                                                    <span className="text-[9px] text-green-400/60">
                                                        {prop.acknowledged_at ? new Date(prop.acknowledged_at).toLocaleDateString() : ''}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                        {proposals.length === 0 && !isLoading && (
                            <div className="glass-panel flex h-64 flex-col items-center justify-center rounded-[2.5rem] border-dashed border-white/5 bg-white/[0.02]">
                                <CheckCircle2 size={48} className="mb-4 text-green-500/20" />
                                <h3 className="text-lg font-bold text-white/60">No orders in this section</h3>
                                <p className="text-sm text-white/30">
                                    {activeTab === 'pr_pending' && "All requisitions have been processed."}
                                    {activeTab === 'approved' && "No approved orders pending release."}
                                    {activeTab === 'sent' && "No orders have been sent yet."}
                                    {activeTab === 'all' && "No orders found."}
                                </p>
                            </div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Right: Engine Stats & Config */}
                <aside className="space-y-6">
                    {/* Workflow Legend */}
                    <div className="glass-panel space-y-4 rounded-3xl p-6">
                        <h3 className="text-sm font-bold uppercase tracking-widest text-white/40">Workflow Stages</h3>
                        <div className="space-y-3">
                            <div className="flex items-center gap-3 p-3 rounded-2xl bg-amber-500/5 border border-amber-500/10">
                                <Clock size={18} className="text-amber-400" />
                                <div className="flex flex-col leading-none">
                                    <span className="text-xs font-bold text-amber-400">1. PR Pending Approval</span>
                                    <span className="text-[10px] text-white/40">Awaiting category owner approval</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 p-3 rounded-2xl bg-blue-500/5 border border-blue-500/10">
                                <FileCheck size={18} className="text-blue-400" />
                                <div className="flex flex-col leading-none">
                                    <span className="text-xs font-bold text-blue-400">2. Approved - Ready</span>
                                    <span className="text-[10px] text-white/40">PO generated, ready for release</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 p-3 rounded-2xl bg-green-500/5 border border-green-500/10">
                                <Send size={18} className="text-green-400" />
                                <div className="flex flex-col leading-none">
                                    <span className="text-xs font-bold text-green-400">3. Sent to Vendor</span>
                                    <span className="text-[10px] text-white/40">PO dispatched via email</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="glass-panel space-y-6 rounded-3xl p-6">
                        <h3 className="text-sm font-bold uppercase tracking-widest text-white/40">Engine Health</h3>

                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <Activity size={16} className="text-brand-400" />
                                    <span className="text-xs text-white/60">Autonomous Logic</span>
                                </div>
                                <span className="rounded-full bg-green-500/10 px-2 py-0.5 text-[9px] font-bold text-green-400 uppercase tracking-widest">Active</span>
                            </div>

                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <UserCheck size={16} className="text-brand-400" />
                                    <span className="text-xs text-white/60">Auto-Release Threshold</span>
                                </div>
                                <span className="text-xs text-white font-mono">₹50,000</span>
                            </div>

                            <div className="h-px bg-white/5" />

                            <div className="space-y-1">
                                <div className="flex items-center justify-between text-[11px]">
                                    <span className="text-white/40">Next ERP Sync</span>
                                    <span className="text-white font-mono">14:02 min</span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
                                    <motion.div
                                        initial={{ width: "60%" }}
                                        animate={{ width: "100%" }}
                                        transition={{ duration: 840, repeat: Infinity }}
                                        className="h-full bg-brand-500"
                                    />
                                </div>
                            </div>
                        </div>

                        <button
                            suppressHydrationWarning
                            className="w-full rounded-2xl bg-brand-500 py-3 text-xs font-bold text-white shadow-lg shadow-brand-500/20 transition-all hover:bg-brand-600 active:scale-95"
                        >
                            Run Demand Scout AI
                        </button>
                    </div>

                    <div className="glass-panel space-y-4 rounded-3xl p-6">
                        <div className="flex items-center gap-3">
                            <AlertCircle size={16} className="text-white/40" />
                            <h3 className="text-xs font-bold uppercase tracking-widest text-white/40">Approver Matrix</h3>
                        </div>
                        <div className="space-y-3">
                            {[
                                { name: "John Doe", role: "P1 Plant Head", limit: "1L+" },
                                { name: "Sourcing Bot", role: "System AI", limit: "50k" },
                            ].map((user) => (
                                <div key={user.name} className="flex items-center gap-3 p-3 rounded-2xl bg-white/5">
                                    <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-white/10 to-transparent flex items-center justify-center text-[10px] font-bold text-white font-mono">
                                        {user.name.split(' ').map(n => n[0]).join('')}
                                    </div>
                                    <div className="flex flex-col leading-none">
                                        <span className="text-xs font-bold text-white/80">{user.name}</span>
                                        <span className="text-[10px] text-white/20">{user.role} • Up to {user.limit}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
}

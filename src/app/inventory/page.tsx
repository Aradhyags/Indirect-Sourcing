"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Package, MapPin, AlertTriangle, Search, Globe, Building2, ChevronRight, Share2, Activity, UploadCloud, Plus, Minus, X, Clock, FileText, History } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { query } from "@/lib/db";

export default function InventoryPage() {
    return (
        <Suspense fallback={<div className="flex h-screen items-center justify-center text-white/40">Loading Inventory...</div>}>
            <InventoryContent />
        </Suspense>
    );
}

function InventoryContent() {
    const searchParams = useSearchParams();
    const orgId = searchParams.get("orgId");
    const entityId = searchParams.get("entityId");
    const userRole = searchParams.get("role");
    const isSuperAdmin = userRole === "SUPER_ADMIN";

    const [viewMode, setViewMode] = useState<"LOCAL" | "GLOBAL">(entityId ? "LOCAL" : "GLOBAL");
    const [selectedItem, setSelectedItem] = useState<string | null>(null);
    const [isMounted, setIsMounted] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [inventory, setInventory] = useState<any[]>([]);
    const [peerStock, setPeerStock] = useState<any[]>([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [entityName, setEntityName] = useState<string>("");
    const [stats, setStats] = useState({
        totalSkus: 0,
        siteRisks: 0,
        aggregatorRisks: 0,
        peerAvailability: 0
    });

    // Transaction state
    const [txnModal, setTxnModal] = useState<{ type: 'RECEIPT' | 'ISSUE', item: any } | null>(null);
    const [txnQuantity, setTxnQuantity] = useState('');
    const [txnReference, setTxnReference] = useState('');
    const [txnRemarks, setTxnRemarks] = useState('');
    const [txnDate, setTxnDate] = useState('');
    const [txnLoading, setTxnLoading] = useState(false);
    const [transactions, setTransactions] = useState<any[]>([]);
    const [showHistory, setShowHistory] = useState(false);
    const [entities, setEntities] = useState<any[]>([]);
    const [selectedEntity, setSelectedEntity] = useState<string>('');

    const fetchInventory = async () => {
        setIsLoading(true);

        let sql = "";
        if (!orgId) {
            // Unrestricted view for Super Admin / Dev
            sql = `SELECT p.id as product_id, p.description as name, p.material_code as code, p.uom, p.description, 
                          SUM(COALESCE(i.current_stock, 0)) as current_stock, 
                          SUM(COALESCE(i.aggregator_stock, 0)) as aggregator_stock, 
                          SUM(COALESCE(i.in_transit_stock, 0)) as in_transit_stock,
                          MIN(COALESCE(i.rop_level_1, p.reorder_point)) as rop_level_1, 
                          MIN(COALESCE(i.rop_level_2, CAST(p.reorder_point * 0.5 AS INTEGER))) as rop_level_2,
                          COALESCE((SELECT SUM(po.ordered_quantity) FROM purchase_orders po WHERE po.product_id = p.id AND po.status IN ('PENDING', 'SENT')), 0) as open_po_qty
                   FROM products p
                   LEFT JOIN inventory i ON p.id = i.product_id
                   GROUP BY p.id, p.description, p.material_code, p.uom
                   ORDER BY p.description ASC`;
        } else if (viewMode === "LOCAL" && entityId) {
            sql = `SELECT p.id as product_id, p.description as name, p.material_code as code, p.uom, p.description,
                          COALESCE(i.current_stock, 0) as current_stock, 
                          COALESCE(i.aggregator_stock, 0) as aggregator_stock, 
                          COALESCE(i.in_transit_stock, 0) as in_transit_stock,
                          COALESCE(i.rop_level_1, p.reorder_point) as rop_level_1, 
                          COALESCE(i.rop_level_2, CAST(p.reorder_point * 0.5 AS INTEGER)) as rop_level_2,
                          COALESCE((SELECT SUM(po.ordered_quantity) FROM purchase_orders po WHERE po.product_id = p.id AND po.requesting_entity_id = '${entityId}' AND po.status IN ('PENDING', 'SENT')), 0) as open_po_qty
                   FROM products p
                   LEFT JOIN inventory i ON p.id = i.product_id AND i.warehouse_id = '${entityId}'
                   WHERE p.org_id = '${orgId}'
                   AND (p.is_site_specific = FALSE OR p.site_id = '${entityId}')
                   ORDER BY p.description ASC`;
        } else {
            // Global Org-Wide Aggregated View
            sql = `SELECT p.id as product_id, p.description as name, p.material_code as code, p.uom, p.description, 
                          SUM(COALESCE(i.current_stock, 0)) as current_stock, 
                          SUM(COALESCE(i.aggregator_stock, 0)) as aggregator_stock, 
                          SUM(COALESCE(i.in_transit_stock, 0)) as in_transit_stock,
                          MIN(COALESCE(i.rop_level_1, p.reorder_point)) as rop_level_1, 
                          MIN(COALESCE(i.rop_level_2, CAST(p.reorder_point * 0.5 AS INTEGER))) as rop_level_2,
                          COALESCE((SELECT SUM(po.ordered_quantity) FROM purchase_orders po JOIN entities e2 ON po.requesting_entity_id = e2.id WHERE po.product_id = p.id AND e2.org_id = '${orgId}' AND po.status IN ('PENDING', 'SENT')), 0) as open_po_qty
                   FROM products p
                   LEFT JOIN (
                       SELECT i2.* FROM inventory i2 JOIN entities e2 ON i2.warehouse_id = e2.id WHERE e2.org_id = '${orgId}'
                   ) i ON p.id = i.product_id
                   WHERE p.org_id = '${orgId}'
                   GROUP BY p.id, p.description, p.material_code, p.uom
                   ORDER BY p.description ASC`;
        }

        if (entityId && entityName === "") {
            const entRes = await query<any>(`SELECT name FROM entities WHERE id = '${entityId}'`);
            if (entRes.success && entRes.data?.[0]) setEntityName(entRes.data[0].name);
        }

        const res = await query<any>(sql);
        if (res.success) {
            const data = res.data || [];
            setInventory(data);

            // Multi-Level Risk Calculation
            const siteRisks = data.filter((item: any) => parseFloat(item.current_stock) <= parseFloat(item.rop_level_1 || "0")).length;
            const aggregatorRisks = data.filter((item: any) => parseFloat(item.aggregator_stock) <= parseFloat(item.rop_level_1 || "0")).length;

            setStats(prev => ({
                ...prev,
                totalSkus: data.length,
                siteRisks,
                aggregatorRisks
            }));
        }
        setIsLoading(false);
    };

    const fetchPeerAvailability = async () => {
        if (!orgId) return;
        const res = await query<any>(`
            SELECT SUM(current_stock) as total 
            FROM inventory i 
            JOIN entities e ON i.warehouse_id = e.id 
            WHERE e.org_id = '${orgId}'
        `);
        setStats(prev => ({
            ...prev,
            peerAvailability: parseInt(res.data?.[0]?.total || "0")
        }));
    };

    const fetchPeerDetails = async (productId: string) => {
        if (!orgId) return;
        const res = await query<any>(`
            SELECT e.name as warehouse_name, i.current_stock 
            FROM inventory i 
            JOIN entities e ON i.warehouse_id = e.id 
            WHERE e.org_id = '${orgId}' AND i.product_id = '${productId}'
            ${entityId ? `AND e.id != '${entityId}'` : ""}
        `);
        if (res.success) {
            setPeerStock(res.data || []);
        }
    };

    const fetchTransactions = async () => {
        if (!orgId) return;
        try {
            const url = `/api/inventory/transaction?orgId=${orgId}${entityId ? `&entityId=${entityId}` : ''}&limit=20`;
            const res = await fetch(url);
            const data = await res.json();
            if (data.success) {
                setTransactions(data.data || []);
            }
        } catch (e) {
            console.error('Failed to fetch transactions', e);
        }
    };

    const fetchEntities = async () => {
        if (!orgId) return;
        try {
            const res = await fetch('/api/query', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sql: `SELECT id, name FROM entities WHERE org_id = '${orgId}'` })
            });
            const data = await res.json();
            if (data.success) {
                setEntities(data.data || data.rows || []);
            }
        } catch (e) {
            console.error('Failed to fetch entities', e);
        }
    };

    const openTxnModal = (type: 'RECEIPT' | 'ISSUE', item: any) => {
        setTxnModal({ type, item });
        setTxnQuantity('');
        setTxnReference('');
        setTxnRemarks('');
        setTxnDate(new Date().toISOString().slice(0, 16));
        setSelectedEntity(entityId || '');
    };

    const submitTransaction = async () => {
        if (!txnModal || !txnQuantity || !selectedEntity) return;

        setTxnLoading(true);
        try {
            const res = await fetch('/api/inventory/transaction', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    orgId,
                    entityId: selectedEntity,
                    productId: txnModal.item.product_id,
                    transactionType: txnModal.type,
                    quantity: parseInt(txnQuantity),
                    referenceNo: txnReference,
                    remarks: txnRemarks,
                    transactionDate: txnDate
                })
            });
            const result = await res.json();
            if (result.success) {
                setTxnModal(null);
                fetchInventory();
                fetchTransactions();

                // Show alert if ROP triggered
                if (result.alert === 'CRITICAL') {
                    alert('⚠️ CRITICAL: Stock fell below ROP Level 2!\n\nA Purchase Requisition has been automatically created and sent for approval.');
                } else if (result.alert === 'WARNING') {
                    alert('⚡ WARNING: Stock is approaching ROP threshold.\n\nConsider placing a replenishment order soon.');
                }
            } else {
                alert(result.error || 'Transaction failed');
            }
        } catch (e) {
            console.error('Transaction error', e);
        }
        setTxnLoading(false);
    };

    useEffect(() => {
        setIsMounted(true);
        fetchInventory();
        fetchPeerAvailability();
        fetchTransactions();
        fetchEntities();
    }, [orgId, entityId, viewMode]);

    useEffect(() => {
        if (selectedItem) {
            fetchPeerDetails(selectedItem);
        }
    }, [selectedItem]);

    if (!isMounted) return null;

    const filteredInventory = inventory.filter(item =>
        item.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.code?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6 pb-20" suppressHydrationWarning>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="font-heading text-2xl font-bold tracking-tight text-white uppercase italic">
                        {viewMode === "LOCAL" && entityName ? entityName : "Global Network Hub"}
                    </h1>
                    <div className="flex items-center gap-2">
                        <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold">
                            {viewMode === "LOCAL" ? `Operational KPIs & Stock for ${entityName || "selected site"}` : "Viewing aggregated Organization-wide stock levels"}
                        </p>
                        <span className="text-[8px] text-white/10 font-mono bg-white/5 px-2 py-0.5 rounded uppercase font-bold">
                            #{orgId?.substring(0, 8)} / @{entityId?.substring(0, 8)} | SQL: {inventory.length}
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={() => fetchInventory()}
                        className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-[10px] font-bold text-white/40 hover:bg-white/10 transition-all uppercase tracking-widest shadow-inner group"
                    >
                        <Activity size={12} className={isLoading ? "animate-spin text-brand-400" : "group-hover:text-brand-400"} />
                        <span>Force Sync</span>
                    </button>
                    {!isSuperAdmin && (
                        <Link
                            href={`/bulk?orgId=${orgId}`}
                            className="flex items-center gap-2 rounded-xl border border-brand-500/20 bg-brand-500/5 px-4 py-2 text-xs font-bold text-brand-400 hover:bg-brand-500/10 transition-all shadow-[0_0_15px_rgba(var(--brand-500),0.1)]"
                        >
                            <UploadCloud size={14} />
                            <span>Bulk Operations</span>
                        </Link>
                    )}
                    <div className="flex items-center rounded-xl border border-white/10 bg-white/5 p-1 shadow-inner">
                        <button
                            suppressHydrationWarning
                            onClick={() => setViewMode("LOCAL")}
                            className={cn(
                                "flex items-center gap-2 rounded-lg px-3 py-1.5 text-[10px] font-bold transition-all",
                                viewMode === "LOCAL" ? "bg-brand-500 text-white shadow-lg" : "text-white/40 hover:text-white"
                            )}
                        >
                            <Building2 size={12} />
                            <span>This Plant</span>
                        </button>
                        <button
                            suppressHydrationWarning
                            onClick={() => setViewMode("GLOBAL")}
                            className={cn(
                                "flex items-center gap-2 rounded-lg px-3 py-1.5 text-[10px] font-bold transition-all",
                                viewMode === "GLOBAL" ? "bg-brand-500 text-white shadow-lg" : "text-white/40 hover:text-white"
                            )}
                        >
                            <Globe size={12} />
                            <span>Org Wide</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* KPI ROW - 3 Columns */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="glass-panel p-5 rounded-2xl border border-white/5 bg-gradient-to-br from-white/[0.05] to-transparent">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-white/30 mb-1">SKU Catalog</p>
                            <h2 className="text-2xl font-bold text-white tracking-tighter">{stats.totalSkus.toLocaleString()}</h2>
                        </div>
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500/10 text-brand-400 shadow-[0_0_10px_rgba(var(--brand-500),0.2)]">
                            <Package size={16} />
                        </div>
                    </div>
                    <div className="mt-4 flex items-center gap-1.5">
                        <div className="h-1 w-1 rounded-full bg-green-500 animate-pulse shadow-[0_0_5px_rgba(34,197,94,0.5)]" />
                        <span className="text-[9px] font-bold text-green-500 uppercase">Live DB Sync Active</span>
                    </div>
                </div>

                <div className="glass-panel p-5 rounded-2xl border border-red-500/20 bg-gradient-to-br from-red-500/[0.05] to-transparent">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-white/30 mb-1">Stock Risks</p>
                            <div className="flex items-baseline gap-3">
                                <div className="flex flex-col">
                                    <h2 className="text-2xl font-bold text-white tracking-tighter">{stats.siteRisks}</h2>
                                    <span className="text-[8px] font-bold text-red-500 uppercase tracking-tighter">Plant</span>
                                </div>
                                <div className="h-8 w-px bg-white/10 mx-1 self-center" />
                                <div className="flex flex-col">
                                    <h2 className="text-2xl font-bold text-white/60 tracking-tighter">{stats.aggregatorRisks}</h2>
                                    <span className="text-[8px] font-bold text-orange-500/60 uppercase tracking-tighter">Hub</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/10 text-red-400">
                            <AlertTriangle size={16} />
                        </div>
                    </div>
                </div>

                <div className="glass-panel p-5 rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-500/[0.05] to-transparent">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-white/30 mb-1">Peer Stock</p>
                            <h2 className="text-2xl font-bold text-white tracking-tighter">{stats.peerAvailability.toLocaleString()}</h2>
                        </div>
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">
                            <Share2 size={16} />
                        </div>
                    </div>
                    <div className="mt-4">
                        <span className="text-[9px] font-bold text-white/40 uppercase tracking-tight">Available within network</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
                <div className="glass-panel overflow-hidden rounded-2xl lg:col-span-3 border border-white/5">
                    <div className="flex items-center justify-between border-b border-white/5 bg-white/[0.02] px-6 py-4">
                        <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold text-white uppercase tracking-wider italic">Detailed Stock Report</h3>
                            <span className="rounded-full bg-brand-500/20 px-2 py-0.5 text-[9px] font-bold text-brand-400">{filteredInventory.length} Items</span>
                        </div>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/20" size={12} />
                            <input
                                type="text"
                                placeholder="Search material..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-64 rounded-xl border border-white/10 bg-black/40 py-1.5 pl-8 pr-3 text-[10px] text-white focus:border-brand-500/50 focus:outline-none transition-all placeholder:text-white/10"
                            />
                        </div>
                    </div>
                    <div className="overflow-x-auto custom-scrollbar">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b border-white/5 text-[9px] uppercase tracking-widest text-white/20 font-bold bg-white/[0.01]">
                                    <th className="px-6 py-4">Material Details</th>
                                    <th className="px-6 py-4">Aggregator</th>
                                    <th className="px-6 py-4">Plant Stock</th>
                                    <th className="px-6 py-4">Open PO</th>
                                    <th className="px-6 py-4">In Transit</th>
                                    <th className="px-6 py-4">Health</th>
                                    <th className="px-6 py-4 text-right pr-8"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {filteredInventory.map((item, i) => {
                                    const isPlantCritical = parseFloat(item.current_stock) <= parseFloat(item.rop_level_2 || "0");
                                    const isPlantRisk = parseFloat(item.current_stock) <= parseFloat(item.rop_level_1 || "0");
                                    const isHubRisk = parseFloat(item.aggregator_stock) <= parseFloat(item.rop_level_1 || "0");

                                    return (
                                        <tr
                                            key={i}
                                            onClick={() => setSelectedItem(item.product_id)}
                                            className={cn(
                                                "group cursor-pointer text-xs transition-all duration-200 hover:bg-white/[0.03]",
                                                selectedItem === item.product_id && "bg-brand-500/10 shadow-[inset_0_0_20px_rgba(var(--brand-500),0.05)]"
                                            )}
                                        >
                                            <td className="px-6 py-5">
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="font-bold text-white group-hover:text-brand-400 transition-colors uppercase italic">{item.name}</span>
                                                    <span className="font-mono text-[9px] text-white/20 tracking-wider">#{item.code}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className="flex flex-col gap-1">
                                                    <span className="font-bold text-white/50">{parseInt(item.aggregator_stock || "0").toLocaleString()}</span>
                                                    {isHubRisk && (
                                                        <span className="text-[8px] font-bold text-orange-500/50 uppercase tracking-tighter">B2B Sourcing Required</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className="flex items-baseline gap-1">
                                                    <span className={cn("text-sm font-black", isPlantCritical ? "text-red-400" : isPlantRisk ? "text-orange-400" : "text-white")}>
                                                        {parseInt(item.current_stock || "0").toLocaleString()}
                                                    </span>
                                                    <span className="text-[9px] font-bold text-white/20 uppercase tracking-tighter">{item.uom}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <span className="font-bold text-brand-400/80">{parseInt(item.open_po_qty || "0").toLocaleString()}</span>
                                            </td>
                                            <td className="px-6 py-5">
                                                <span className="font-bold text-blue-400/80">{parseInt(item.in_transit_stock || "0").toLocaleString()}</span>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className="flex flex-col gap-2">
                                                    {/* Plant Health */}
                                                    <div className="flex items-center gap-2">
                                                        <div className={cn(
                                                            "h-1.5 w-1.5 rounded-full",
                                                            isPlantCritical ? "bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.5)]" :
                                                                isPlantRisk ? "bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.3)]" :
                                                                    "bg-green-500/50"
                                                        )} />
                                                        <span className={cn(
                                                            "text-[8px] font-bold uppercase tracking-widest",
                                                            isPlantCritical ? "text-red-400" : isPlantRisk ? "text-orange-400" : "text-white/20"
                                                        )}>
                                                            Plant: {isPlantCritical ? "Critical" : isPlantRisk ? "Risk" : "Stable"}
                                                        </span>
                                                    </div>
                                                    {/* Hub Health */}
                                                    <div className="flex items-center gap-2">
                                                        <div className={cn(
                                                            "h-1.5 w-1.5 rounded-full",
                                                            isHubRisk ? "bg-orange-500/40" : "bg-green-500/20"
                                                        )} />
                                                        <span className={cn(
                                                            "text-[8px] font-bold uppercase tracking-widest",
                                                            isHubRisk ? "text-orange-500/50" : "text-white/10"
                                                        )}>
                                                            Hub: {isHubRisk ? "Supply Risk" : "Stable"}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5 text-right pr-8">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); openTxnModal('RECEIPT', item); }}
                                                        className="p-2 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-all"
                                                        title="Record Receipt"
                                                    >
                                                        <Plus size={14} />
                                                    </button>
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); openTxnModal('ISSUE', item); }}
                                                        className="p-2 rounded-lg bg-orange-500/10 text-orange-400 hover:bg-orange-500/20 transition-all"
                                                        title="Record Issue"
                                                    >
                                                        <Minus size={14} />
                                                    </button>
                                                    <ChevronRight size={14} className={cn(
                                                        "transition-transform duration-300",
                                                        selectedItem === item.product_id ? "translate-x-1 text-brand-400" : "text-white/10 group-hover:text-white/30"
                                                    )} />
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}

                                {filteredInventory.length === 0 && !isLoading && (
                                    <tr>
                                        <td colSpan={7} className="py-24 text-center">
                                            <Package size={40} className="mx-auto mb-4 text-white/5" />
                                            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/20">System ready / No catalog results</p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="space-y-6">
                    <AnimatePresence mode="wait">
                        {selectedItem ? (
                            <motion.div
                                key={selectedItem}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="glass-panel p-5 rounded-2xl border border-brand-500/20 bg-brand-500/[0.02]"
                            >
                                <div className="mb-4 flex items-center justify-between">
                                    <h4 className="text-[10px] font-black uppercase tracking-widest text-brand-400">Regional Split</h4>
                                    <Activity size={12} className="text-brand-400/40" />
                                </div>

                                <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1 custom-scrollbar">
                                    {peerStock.map((peer, i) => (
                                        <div key={i} className="group rounded-xl bg-white/[0.03] p-3 border border-white/5 transition-all hover:bg-white/[0.06]">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-[10px] font-bold text-white/80">{peer.warehouse_name}</span>
                                                <span className={cn(
                                                    "rounded-lg px-2 py-0.5 text-[9px] font-black",
                                                    parseInt(peer.current_stock) > 0 ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"
                                                )}>
                                                    {parseInt(peer.current_stock).toLocaleString()}
                                                </span>
                                            </div>
                                            <div className="h-1 w-full rounded-full bg-white/5 overflow-hidden">
                                                <div
                                                    className="h-full bg-brand-500 transition-all duration-700"
                                                    style={{ width: `${Math.min(100, (parseInt(peer.current_stock) / 100) * 100)}%` }}
                                                />
                                            </div>
                                        </div>
                                    ))}

                                    {peerStock.length === 0 && (
                                        <div className="text-center py-6">
                                            <p className="text-[9px] font-bold text-white/20 uppercase tracking-widest">Global Network Empty</p>
                                        </div>
                                    )}

                                    <button className="w-full rounded-xl bg-brand-500/10 py-3 text-[10px] font-black text-brand-400 hover:bg-brand-500 hover:text-white transition-all mt-4 uppercase tracking-widest shadow-[0_0_20px_rgba(var(--brand-500),0.1)]">
                                        Source from Peer
                                    </button>
                                </div>
                            </motion.div>
                        ) : (
                            <div className="glass-panel p-8 rounded-2xl border-dashed border-white/10 flex flex-col items-center justify-center text-center bg-white/[0.01]">
                                <Share2 size={24} className="text-white/5 mb-3" />
                                <p className="text-[9px] font-bold uppercase tracking-widest text-white/20">Select item for<br />Network Split</p>
                            </div>
                        )}
                    </AnimatePresence>

                    <div className="glass-panel p-5 rounded-2xl border border-white/5 shadow-xl bg-gradient-to-b from-white/[0.02] to-transparent">
                        <div className="flex items-center gap-2 mb-4">
                            <MapPin size={12} className="text-brand-400" />
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-white/40">Logistics Context</h4>
                        </div>
                        <div className="space-y-3">
                            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/5 transition-all hover:bg-white/[0.04]">
                                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-green-500/10 text-green-400">
                                    <Activity size={12} />
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-[9px] font-bold text-white uppercase tracking-wider">Network Integrity</span>
                                    <span className="text-[10px] text-green-400 font-bold uppercase">99.2% Optimal</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/5 transition-all hover:bg-white/[0.04]">
                                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-500/10 text-brand-400">
                                    <MapPin size={12} />
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-[9px] font-bold text-white uppercase tracking-wider">Routing Policy</span>
                                    <span className="text-[10px] text-white/30 italic">Admin Determined</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Transaction History Section */}
            <div className="glass-panel rounded-2xl overflow-hidden border border-white/5 mt-6">
                <div className="flex items-center justify-between border-b border-white/5 bg-white/[0.02] px-6 py-4">
                    <div className="flex items-center gap-2">
                        <History size={14} className="text-brand-400" />
                        <h3 className="text-sm font-bold text-white uppercase tracking-wider italic">Transaction History</h3>
                        <span className="rounded-full bg-brand-500/20 px-2 py-0.5 text-[9px] font-bold text-brand-400">{transactions.length} Recent</span>
                    </div>
                    <button
                        onClick={fetchTransactions}
                        className="text-[10px] font-bold text-white/40 hover:text-brand-400 transition-all uppercase tracking-widest"
                    >
                        Refresh
                    </button>
                </div>
                <div className="overflow-x-auto custom-scrollbar">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-white/5 text-[9px] uppercase tracking-widest text-white/20 font-bold bg-white/[0.01]">
                                <th className="px-6 py-3">Date/Time</th>
                                <th className="px-6 py-3">Type</th>
                                <th className="px-6 py-3">Material</th>
                                <th className="px-6 py-3">Entity</th>
                                <th className="px-6 py-3">Qty</th>
                                <th className="px-6 py-3">Reference</th>
                                <th className="px-6 py-3">Remarks</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {transactions.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="py-12 text-center">
                                        <FileText size={32} className="mx-auto mb-3 text-white/5" />
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-white/20">No transactions recorded yet</p>
                                    </td>
                                </tr>
                            ) : transactions.map((txn, i) => (
                                <tr key={i} className="text-xs hover:bg-white/[0.02] transition-all">
                                    <td className="px-6 py-3">
                                        <div className="flex items-center gap-2">
                                            <Clock size={10} className="text-white/20" />
                                            <span className="text-white/60 font-mono text-[10px]">
                                                {new Date(txn.transaction_date).toLocaleString()}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-3">
                                        <span className={cn(
                                            "px-2 py-1 rounded-lg text-[9px] font-bold uppercase",
                                            txn.transaction_type === 'RECEIPT'
                                                ? "bg-green-500/10 text-green-400"
                                                : "bg-orange-500/10 text-orange-400"
                                        )}>
                                            {txn.transaction_type === 'RECEIPT' ? '+ Receipt' : '- Issue'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-3">
                                        <div className="flex flex-col">
                                            <span className="font-bold text-white text-[10px] uppercase">{txn.product_name}</span>
                                            <span className="text-white/30 font-mono text-[9px]">{txn.material_code}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-3 text-white/60 text-[10px]">{txn.entity_name}</td>
                                    <td className="px-6 py-3">
                                        <span className={cn(
                                            "font-bold",
                                            txn.transaction_type === 'RECEIPT' ? "text-green-400" : "text-orange-400"
                                        )}>
                                            {txn.transaction_type === 'RECEIPT' ? '+' : '-'}{txn.quantity}
                                        </span>
                                    </td>
                                    <td className="px-6 py-3 text-white/40 font-mono text-[10px]">{txn.reference_no || '-'}</td>
                                    <td className="px-6 py-3 text-white/30 text-[10px] max-w-[150px] truncate">{txn.remarks || '-'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Transaction Modal */}
            <AnimatePresence>
                {txnModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
                        <motion.div
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                            onClick={() => setTxnModal(null)}
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                            className="glass-panel relative w-full max-w-md p-8 rounded-[2.5rem]"
                        >
                            <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-3">
                                    <div className={cn(
                                        "h-10 w-10 rounded-xl flex items-center justify-center",
                                        txnModal.type === 'RECEIPT' ? "bg-green-500/10 text-green-400" : "bg-orange-500/10 text-orange-400"
                                    )}>
                                        {txnModal.type === 'RECEIPT' ? <Plus size={20} /> : <Minus size={20} />}
                                    </div>
                                    <div>
                                        <h4 className="text-lg font-bold text-white">
                                            {txnModal.type === 'RECEIPT' ? 'Record Receipt' : 'Record Issue'}
                                        </h4>
                                        <p className="text-xs text-white/40">{txnModal.item.name}</p>
                                    </div>
                                </div>
                                <button onClick={() => setTxnModal(null)} className="text-white/40 hover:text-white">
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-2 block">
                                        Entity / Plant *
                                    </label>
                                    <select
                                        value={selectedEntity}
                                        onChange={(e) => setSelectedEntity(e.target.value)}
                                        className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white focus:border-brand-500/50 focus:outline-none"
                                    >
                                        <option value="">Select Entity</option>
                                        {entities.map(e => (
                                            <option key={e.id} value={e.id}>{e.name}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-2 block">
                                        Quantity *
                                    </label>
                                    <input
                                        type="number"
                                        value={txnQuantity}
                                        onChange={(e) => setTxnQuantity(e.target.value)}
                                        placeholder="Enter quantity"
                                        min="1"
                                        className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white focus:border-brand-500/50 focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-2 block">
                                        {txnModal.type === 'RECEIPT' ? 'Receipt Date/Time' : 'Issue Date/Time'}
                                    </label>
                                    <input
                                        type="datetime-local"
                                        value={txnDate}
                                        onChange={(e) => setTxnDate(e.target.value)}
                                        className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white focus:border-brand-500/50 focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-2 block">
                                        Reference No (GRN/PO/WO)
                                    </label>
                                    <input
                                        type="text"
                                        value={txnReference}
                                        onChange={(e) => setTxnReference(e.target.value)}
                                        placeholder="Optional reference number"
                                        className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white focus:border-brand-500/50 focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-2 block">
                                        Remarks
                                    </label>
                                    <textarea
                                        value={txnRemarks}
                                        onChange={(e) => setTxnRemarks(e.target.value)}
                                        placeholder="Optional notes"
                                        rows={2}
                                        className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white focus:border-brand-500/50 focus:outline-none resize-none"
                                    />
                                </div>

                                <button
                                    onClick={submitTransaction}
                                    disabled={txnLoading || !txnQuantity || !selectedEntity}
                                    className={cn(
                                        "w-full py-4 rounded-xl font-bold text-sm uppercase tracking-widest transition-all",
                                        txnModal.type === 'RECEIPT'
                                            ? "bg-green-500 text-white hover:bg-green-600 disabled:bg-green-500/30"
                                            : "bg-orange-500 text-white hover:bg-orange-600 disabled:bg-orange-500/30",
                                        "disabled:cursor-not-allowed"
                                    )}
                                >
                                    {txnLoading ? 'Processing...' : (txnModal.type === 'RECEIPT' ? 'Record Receipt' : 'Record Issue')}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}

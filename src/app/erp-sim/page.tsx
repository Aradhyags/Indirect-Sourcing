"use client";

import React, { useState, useEffect } from "react";
import {
    Database,
    RefreshCcw,
    Zap,
    ArrowDownCircle,
    Settings,
    AlertTriangle,
    CheckCircle2,
    ArrowRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

export default function ErpSimPage() {
    const [mounted, setMounted] = useState(false);
    const [inventory, setInventory] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isActioning, setIsActioning] = useState<string | null>(null);

    const fetchInventory = async () => {
        setIsLoading(true);
        const res = await fetch('/api/erp-sim');
        const data = await res.json();
        if (data.success) {
            setInventory(data.data || []);
        }
        setIsLoading(false);
    };

    useEffect(() => {
        setMounted(true);
        fetchInventory();
    }, []);

    const triggerConsumption = async () => {
        setIsActioning('consume');
        await fetch('/api/erp-sim', {
            method: 'POST',
            body: JSON.stringify({ action: 'consume_all' })
        });
        await fetchInventory();
        setIsActioning(null);
    };

    const updateStock = async (id: string, current: number, field: string = 'external') => {
        const fieldLabel = field === 'aggregator' ? 'Aggregator Stock' : field === 'transit' ? 'In-Transit' : 'ERP Customer Stock';
        const val = prompt(`Enter new value for ${fieldLabel}:`, current.toString());
        if (val === null) return;

        setIsActioning(id);
        await fetch('/api/erp-sim', {
            method: 'POST',
            body: JSON.stringify({ action: 'update', id, field, amount: parseInt(val) })
        });
        await fetchInventory();
        setIsActioning(null);
    };

    const syncToPlatform = async () => {
        setIsActioning('sync');
        await fetch('/api/erp-sim', {
            method: 'POST',
            body: JSON.stringify({ action: 'sync_to_platform' })
        });
        setIsActioning(null);
        alert("Platform Synchronization Complete! Check the Control Tower.");
    };

    if (!mounted) return <div className="min-h-screen bg-[#0a0a0a]" />;

    return (
        <div className="space-y-8 pb-20">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="font-heading text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                        <Database className="text-white/40" />
                        External ERP <span className="text-white/20 font-light">Simulator</span>
                    </h1>
                    <p className="text-white/40 italic">Managing customer-side inventory state for autonomous testing</p>
                </div>

                <div className="flex gap-4">
                    <button
                        onClick={fetchInventory}
                        disabled={isLoading}
                        className="rounded-2xl border border-white/5 bg-white/5 p-3 text-white/60 hover:text-white transition-all"
                    >
                        <RefreshCcw size={20} className={isLoading ? "animate-spin" : ""} />
                    </button>
                    <button
                        onClick={triggerConsumption}
                        disabled={isActioning !== null}
                        className="premium-gradient flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold text-white shadow-xl shadow-brand-500/10 active:scale-95 transition-all"
                    >
                        <Zap size={18} className={isActioning === 'consume' ? "animate-pulse" : ""} />
                        {isActioning === 'consume' ? "Simulating Use..." : "Simulate Consumption"}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6">
                <div className="glass-panel overflow-hidden rounded-[2.5rem]">
                    <div className="bg-white/5 p-6 border-b border-white/5 flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-widest text-white/40">Warehouse Inventory (ERP View)</h3>
                        <div className="flex items-center gap-2 text-[10px] text-green-400 font-bold bg-green-500/5 px-2 py-1 rounded-lg">
                            <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                            Live ERP Feed
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b border-white/5 text-[10px] uppercase tracking-widest text-white/30">
                                    <th className="px-8 py-5 font-bold">Material</th>
                                    <th className="px-8 py-5 font-bold">Site</th>
                                    <th className="px-8 py-5 font-bold">Aggregator Stock</th>
                                    <th className="px-8 py-5 font-bold">Hub-Transit</th>
                                    <th className="px-8 py-5 font-bold">Customer Stock</th>
                                    <th className="px-8 py-5 font-bold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                <AnimatePresence>
                                    {inventory.map((item, i) => (
                                        <motion.tr
                                            key={item.id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: i * 0.05 }}
                                            className="group transition-colors hover:bg-white/[0.02]"
                                        >
                                            <td className="px-8 py-5">
                                                <div className="flex flex-col">
                                                    <span className="text-sm font-bold text-white">{item.material_code}</span>
                                                    <span className="text-[10px] text-white/20 uppercase tracking-tight">External SKU</span>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5">
                                                <span className="text-xs font-bold text-white/60">{item.site_code}</span>
                                            </td>
                                            <td className="px-8 py-5">
                                                <button onClick={() => updateStock(item.id, item.aggregator_stock, 'aggregator')} className="text-sm font-bold text-white/80 hover:text-white transition-colors">
                                                    {item.aggregator_stock || 0}
                                                </button>
                                            </td>
                                            <td className="px-8 py-5">
                                                <button onClick={() => updateStock(item.id, item.in_transit_stock, 'transit')} className="text-sm font-bold text-blue-400 hover:brightness-125 transition-colors">
                                                    {item.in_transit_stock || 0}
                                                </button>
                                            </td>
                                            <td className="px-8 py-5">
                                                <div className="flex items-center gap-2">
                                                    <span className={cn(
                                                        "text-lg font-black tracking-tighter",
                                                        item.external_stock < 100 ? "text-orange-400" : "text-white"
                                                    )}>
                                                        {item.external_stock}
                                                    </span>
                                                    {item.external_stock < 100 && <AlertTriangle size={12} className="text-orange-400" />}
                                                </div>
                                            </td>
                                            <td className="px-8 py-5 text-right">
                                                <button
                                                    onClick={() => updateStock(item.id, item.external_stock)}
                                                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white/40 hover:bg-white/10 hover:text-white transition-all active:scale-95 outline-none"
                                                >
                                                    {isActioning === item.id ? "Saving..." : "Edit Stock"}
                                                </button>
                                            </td>
                                        </motion.tr>
                                    ))}
                                </AnimatePresence>
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="glass-panel p-8 rounded-[2.5rem] bg-brand-500/5 border-brand-500/10">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="h-10 w-10 rounded-2xl bg-brand-500/10 flex items-center justify-center text-brand-400">
                                <RefreshCcw size={20} />
                            </div>
                            <div>
                                <h3 className="font-bold text-white">Platform Sync</h3>
                                <p className="text-xs text-brand-400/60 font-medium">Trigger Aradhya Scout Integration</p>
                            </div>
                        </div>
                        <p className="text-sm text-white/40 leading-relaxed mb-8">
                            This action forces the platform to pull the current "External" stock levels and update the Control Tower inventory status.
                        </p>
                        <button
                            disabled={isActioning !== null}
                            onClick={syncToPlatform}
                            className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-500 text-white text-xs font-bold uppercase tracking-widest shadow-xl shadow-brand-500/20 active:scale-95 transition-all outline-none disabled:opacity-50"
                        >
                            {isActioning === 'sync' ? "Propagating Changes..." : "Sync to Aradhya Platform"} <ArrowRight size={14} />
                        </button>
                    </div>

                    <div className="glass-panel p-8 rounded-[2.5rem] bg-white/[0.01]">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="h-10 w-10 rounded-2xl bg-white/5 flex items-center justify-center text-white/40">
                                <Settings size={20} />
                            </div>
                            <div>
                                <h3 className="font-bold text-white text-white/60">Sim Settings</h3>
                                <p className="text-xs text-white/20 font-medium tracking-wide">Configure consumption behavior</p>
                            </div>
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between text-xs">
                                <span className="text-white/30">Consumption Range</span>
                                <span className="text-white font-mono">10 - 50 units</span>
                            </div>
                            <div className="flex items-center justify-between text-xs">
                                <span className="text-white/30">Scout Decisioning</span>
                                <span className="text-green-400 font-bold uppercase tracking-widest">Autonomous</span>
                            </div>
                            <div className="h-px bg-white/5 my-4" />
                            <div className="bg-orange-500/5 border border-orange-500/20 p-4 rounded-2xl flex items-start gap-3">
                                <AlertTriangle className="text-orange-400 shrink-0" size={16} />
                                <p className="text-[11px] text-orange-400/80 leading-relaxed">
                                    Decreasing stock below **50 units** will trigger an autonomous PO release on the platform.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

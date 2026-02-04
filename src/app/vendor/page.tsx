"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
    Store,
    ClipboardList,
    TrendingUp,
    Clock,
    CheckCircle2,
    Package,
    FileText,
    AlertCircle
} from "lucide-react";
import { query } from "@/lib/db";
import Link from "next/link";

function VendorDashboardContent() {
    const searchParams = useSearchParams();
    const vendorId = searchParams.get("vendorId");

    const [vendorInfo, setVendorInfo] = useState<any>(null);
    const [stats, setStats] = useState({
        pendingOrders: 0,
        acceptedOrders: 0,
        activeContracts: 0,
        totalValue: 0
    });

    useEffect(() => {
        const fetchData = async () => {
            if (!vendorId) return;

            const vendorRes = await query<any>(`SELECT * FROM suppliers WHERE id = '${vendorId}'`);
            if (vendorRes.success && vendorRes.data?.[0]) {
                setVendorInfo(vendorRes.data[0]);
            }

            const pendingRes = await query<any>(`
                SELECT COUNT(*) as count FROM purchase_orders 
                WHERE supplier_id = '${vendorId}' AND status = 'SENT'
            `);

            const contractsRes = await query<any>(`
                SELECT COUNT(*) as count FROM vendor_contracts 
                WHERE vendor_id = '${vendorId}' AND status = 'ACTIVE'
            `);

            setStats({
                pendingOrders: parseInt(pendingRes.data?.[0]?.count || "0"),
                acceptedOrders: 0,
                activeContracts: parseInt(contractsRes.data?.[0]?.count || "0"),
                totalValue: 0
            });
        };
        fetchData();
    }, [vendorId]);

    if (!vendorId) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="text-center">
                    <Store size={48} className="mx-auto mb-4 text-orange-400/30" />
                    <h2 className="text-xl font-bold text-white mb-2">Vendor Login Required</h2>
                    <p className="text-white/40">Please log in with your vendor credentials</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="font-heading text-3xl font-bold tracking-tight text-white uppercase italic">
                        {vendorInfo?.name || "Vendor Dashboard"}
                    </h1>
                    <p className="text-white/40">Vendor Portal • Aradhya Global Services</p>
                </div>
                <div className="flex gap-3">
                    <Link
                        href={`/vendor/orders?vendorId=${vendorId}`}
                        className="flex items-center gap-2 rounded-xl bg-orange-500/10 border border-orange-500/30 px-4 py-2 text-sm font-bold text-orange-400 hover:bg-orange-500/20 transition-colors"
                    >
                        <ClipboardList size={16} />
                        View Orders
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="glass-panel p-4 border-l-4 border-orange-500">
                    <Clock size={20} className="text-orange-400 mb-2" />
                    <p className="text-2xl font-bold text-white">{stats.pendingOrders}</p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/30 mt-1">Pending Orders</p>
                </div>
                <div className="glass-panel p-4 border-l-4 border-emerald-500">
                    <CheckCircle2 size={20} className="text-emerald-400 mb-2" />
                    <p className="text-2xl font-bold text-white">{stats.acceptedOrders}</p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/30 mt-1">Accepted</p>
                </div>
                <div className="glass-panel p-4 border-l-4 border-blue-500">
                    <FileText size={20} className="text-blue-400 mb-2" />
                    <p className="text-2xl font-bold text-white">{stats.activeContracts}</p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/30 mt-1">Active Contracts</p>
                </div>
                <div className="glass-panel p-4 border-l-4 border-purple-500">
                    <TrendingUp size={20} className="text-purple-400 mb-2" />
                    <p className="text-2xl font-bold text-white">₹{stats.totalValue.toLocaleString()}</p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/30 mt-1">MTD Value</p>
                </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                <div className="glass-panel p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold text-white">Recent Orders</h3>
                        <Link href={`/vendor/orders?vendorId=${vendorId}`} className="text-xs text-orange-400 hover:underline">View All</Link>
                    </div>
                    {stats.pendingOrders > 0 ? (
                        <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-orange-500/10 border border-orange-500/20">
                            <div className="flex items-center gap-3">
                                <AlertCircle size={16} className="text-orange-400" />
                                <span className="text-sm text-white">{stats.pendingOrders} orders awaiting your action</span>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-6 text-white/40">
                            <Package size={32} className="mx-auto mb-2 opacity-30" />
                            <p className="text-sm">No pending orders</p>
                        </div>
                    )}
                </div>

                <div className="glass-panel p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold text-white">Contract Summary</h3>
                        <Link href={`/vendor/contracts?vendorId=${vendorId}`} className="text-xs text-orange-400 hover:underline">View All</Link>
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-white/5">
                            <span className="text-sm text-white/60">Active Contracts</span>
                            <span className="text-sm font-bold text-white">{stats.activeContracts}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function VendorDashboard() {
    return (
        <Suspense fallback={<div className="text-white/40 text-center py-8">Loading...</div>}>
            <VendorDashboardContent />
        </Suspense>
    );
}

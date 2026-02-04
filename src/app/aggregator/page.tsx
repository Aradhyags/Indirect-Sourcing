"use client";

import React, { useEffect, useState } from "react";
import {
    Layers,
    TrendingUp,
    Package,
    Truck,
    AlertCircle,
    CheckCircle2,
    Clock,
    ArrowUpRight,
    ArrowDownRight,
    BarChart3
} from "lucide-react";
import { query } from "@/lib/db";
import Link from "next/link";

export default function AggregatorDashboard() {
    const [stats, setStats] = useState({
        activeCustomers: 0,
        activeVendors: 0,
        pendingInbound: 0,
        pendingOutbound: 0,
        contractsActive: 0,
        warehouseStock: 0
    });

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const custRes = await query<any>(`SELECT COUNT(*) as count FROM organizations`);
                const vendRes = await query<any>(`SELECT COUNT(*) as count FROM suppliers`);
                const inboundRes = await query<any>(`SELECT COUNT(*) as count FROM purchase_orders WHERE status = 'SENT'`);
                const outboundRes = await query<any>(`SELECT COUNT(*) as count FROM purchase_orders WHERE status = 'PR_PENDING_APPROVAL'`);
                const contractsRes = await query<any>(`SELECT COUNT(*) as count FROM vendor_contracts WHERE status = 'ACTIVE'`);

                setStats({
                    activeCustomers: parseInt(custRes.data?.[0]?.count || "0"),
                    activeVendors: parseInt(vendRes.data?.[0]?.count || "0"),
                    pendingInbound: parseInt(inboundRes.data?.[0]?.count || "0"),
                    pendingOutbound: parseInt(outboundRes.data?.[0]?.count || "0"),
                    contractsActive: parseInt(contractsRes.data?.[0]?.count || "0"),
                    warehouseStock: 0
                });
            } catch (error) {
                console.error("Failed to fetch stats:", error);
            }
        };
        fetchStats();
    }, []);

    const statCards = [
        { label: "Active Customers", value: stats.activeCustomers, icon: Layers, color: "blue" },
        { label: "Active Vendors", value: stats.activeVendors, icon: Package, color: "orange" },
        { label: "Active Contracts", value: stats.contractsActive, icon: CheckCircle2, color: "emerald" },
        { label: "Pending Inbound", value: stats.pendingInbound, icon: ArrowDownRight, color: "purple" },
        { label: "Pending Outbound", value: stats.pendingOutbound, icon: ArrowUpRight, color: "pink" },
        { label: "Alerts", value: 0, icon: AlertCircle, color: "red" },
    ];

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="font-heading text-3xl font-bold tracking-tight text-white uppercase italic">
                        Aggregator Operations
                    </h1>
                    <p className="text-white/40">Aradhya Global Services • Central Command</p>
                </div>
                <div className="flex gap-3">
                    <Link
                        href="/aggregator/contracts"
                        className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-2 text-sm font-bold text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                    >
                        <TrendingUp size={16} />
                        Manage Contracts
                    </Link>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {statCards.map((stat, i) => (
                    <div key={i} className="glass-panel p-4">
                        <div className="flex items-center justify-between mb-2">
                            <stat.icon size={20} className={`text-${stat.color}-400`} />
                            <span className="text-[10px] font-bold uppercase tracking-widest text-white/30">{stat.label}</span>
                        </div>
                        <p className="text-2xl font-bold text-white">{stat.value}</p>
                    </div>
                ))}
            </div>

            {/* Quick Actions */}
            <div className="grid md:grid-cols-2 gap-6">
                <div className="glass-panel p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold text-white">Inbound Queue</h3>
                        <Link href="/aggregator/inbound" className="text-xs text-emerald-400 hover:underline">View All</Link>
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-white/5">
                            <div className="flex items-center gap-3">
                                <ArrowDownRight size={16} className="text-purple-400" />
                                <span className="text-sm text-white/60">POs awaiting vendor confirmation</span>
                            </div>
                            <span className="text-sm font-bold text-white">{stats.pendingInbound}</span>
                        </div>
                        <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-white/5">
                            <div className="flex items-center gap-3">
                                <Truck size={16} className="text-blue-400" />
                                <span className="text-sm text-white/60">Shipments in transit</span>
                            </div>
                            <span className="text-sm font-bold text-white">--</span>
                        </div>
                    </div>
                </div>

                <div className="glass-panel p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold text-white">Outbound Queue</h3>
                        <Link href="/aggregator/outbound" className="text-xs text-emerald-400 hover:underline">View All</Link>
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-white/5">
                            <div className="flex items-center gap-3">
                                <Clock size={16} className="text-orange-400" />
                                <span className="text-sm text-white/60">Customer orders pending</span>
                            </div>
                            <span className="text-sm font-bold text-white">{stats.pendingOutbound}</span>
                        </div>
                        <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-white/5">
                            <div className="flex items-center gap-3">
                                <CheckCircle2 size={16} className="text-emerald-400" />
                                <span className="text-sm text-white/60">Ready to ship</span>
                            </div>
                            <span className="text-sm font-bold text-white">--</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Activity */}
            <div className="glass-panel p-6">
                <h3 className="text-lg font-bold text-white mb-4">Recent Activity</h3>
                <div className="text-center py-8 text-white/40">
                    <BarChart3 size={40} className="mx-auto mb-2 opacity-30" />
                    <p>Activity timeline will appear here</p>
                </div>
            </div>
        </div>
    );
}

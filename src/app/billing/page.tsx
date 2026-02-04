"use client";

import React from "react";
import { CreditCard, FileText, Clock, TrendingUp, Download, PieChart, ArrowUpRight, Building2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

const billableEntities = [
    { name: "Aradhya Global Services (Parent)", type: "ORG", spend: "₹1,24,500", status: "Active", count: 12 },
    { name: "Chennai Hub", type: "PLANT", spend: "₹42,000", status: "Active", count: 4 },
    { name: "Pune Plant A-1", type: "PLANT", spend: "₹0 (Org Billed)", status: "Internal", count: 8 },
];

const invoices = [
    { id: "INV-2026-001", entity: "Aradhya Global Services", date: "Jan 28, 2026", amount: "₹12,500", status: "PENDING" },
    { id: "INV-2026-002", entity: "Chennai Hub", date: "Jan 25, 2026", amount: "₹8,400", status: "PAID" },
    { id: "INV-2026-003", entity: "Aradhya Global Services", date: "Jan 15, 2026", amount: "₹45,000", status: "PAID" },
];

export default function BillingPage() {
    const [isMounted, setIsMounted] = React.useState(false);

    React.useEffect(() => {
        setIsMounted(true);
    }, []);

    if (!isMounted) return null;

    return (
        <div className="space-y-8 pb-20" suppressHydrationWarning>
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="font-heading text-3xl font-bold tracking-tight text-white">Financial Matrix</h1>
                    <p className="text-sm text-white/40">Multi-Entity Billing & Spend Distribution</p>
                </div>
                <button suppressHydrationWarning className="flex items-center gap-2 rounded-2xl bg-white text-black px-6 py-3 text-sm font-bold shadow-xl transition-transform active:scale-95">
                    <Download size={18} />
                    <span>Download Report</span>
                </button>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <div className="glass-panel p-6 rounded-3xl relative overflow-hidden">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-500/10 text-green-400 mb-4">
                        <TrendingUp size={20} />
                    </div>
                    <p className="text-xs font-bold uppercase tracking-widest text-white/30">MTD Total Spend</p>
                    <h2 className="text-3xl font-bold text-white">₹2,84,000</h2>
                    <div className="mt-2 flex items-center gap-1 text-[10px] text-green-400">
                        <ArrowUpRight size={12} />
                        <span>+14% vs last month</span>
                    </div>
                </div>

                <div className="glass-panel p-6 rounded-3xl">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400 mb-4">
                        <Clock size={20} />
                    </div>
                    <p className="text-xs font-bold uppercase tracking-widest text-white/30">Pending Approvals</p>
                    <h2 className="text-3xl font-bold text-white">₹42,500</h2>
                    <p className="mt-2 text-[10px] text-white/40">Across 3 parent organizations</p>
                </div>

                <div className="glass-panel p-6 rounded-3xl">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/10 text-brand-400 mb-4">
                        <PieChart size={20} />
                    </div>
                    <p className="text-xs font-bold uppercase tracking-widest text-white/30">Billing Sites</p>
                    <h2 className="text-3xl font-bold text-white">04 Active</h2>
                    <p className="mt-2 text-[10px] text-brand-400">Hybrid routing enabled</p>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
                <div className="lg:col-span-2 space-y-6">
                    <div className="glass-panel rounded-[2rem] overflow-hidden">
                        <div className="border-b border-white/5 bg-white/[0.02] p-6">
                            <h3 className="font-heading font-semibold text-white">Spend Breakdown by Entity</h3>
                        </div>
                        <div className="divide-y divide-white/5">
                            {billableEntities.map((ent, i) => (
                                <div key={i} className="flex items-center justify-between p-6 hover:bg-white/[0.01] transition-colors">
                                    <div className="flex items-center gap-4">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 text-white/30">
                                            <Building2 size={18} />
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="font-bold text-white">{ent.name}</span>
                                            <span className="text-[10px] text-white/30 uppercase tracking-widest">{ent.type} • {ent.count} POs</span>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-lg font-bold text-white">{ent.spend}</div>
                                        <span className="text-[10px] text-brand-400 font-bold uppercase tracking-tighter">View Ledger</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="glass-panel rounded-[2rem] overflow-hidden">
                        <div className="border-b border-white/5 bg-white/[0.02] p-6">
                            <h3 className="font-heading font-semibold text-white">Recent Invoices</h3>
                        </div>
                        <table className="w-full text-left">
                            <thead className="bg-white/5 text-[9px] uppercase tracking-widest text-white/20">
                                <tr>
                                    <th className="px-6 py-3 font-bold">Invoiced To</th>
                                    <th className="px-6 py-3 font-bold">Ref No</th>
                                    <th className="px-6 py-3 font-bold">Date</th>
                                    <th className="px-6 py-3 font-bold">Amount</th>
                                    <th className="px-6 py-3 font-bold">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {invoices.map((inv, i) => (
                                    <tr key={i} className="text-[11px] group hover:bg-white/[0.01]">
                                        <td className="px-6 py-4 font-bold text-white/80">{inv.entity}</td>
                                        <td className="px-6 py-4 font-mono text-white/40">{inv.id}</td>
                                        <td className="px-6 py-4 text-white/40">{inv.date}</td>
                                        <td className="px-6 py-4 font-bold text-brand-400">{inv.amount}</td>
                                        <td className="px-6 py-4">
                                            <span className={cn(
                                                "rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest",
                                                inv.status === "PAID" ? "bg-green-500/10 text-green-400" : "bg-orange-500/10 text-orange-400"
                                            )}>
                                                {inv.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <aside className="space-y-6">
                    <div className="glass-panel p-6 rounded-[2rem] bg-brand-500/5 border-brand-500/10">
                        <h3 className="text-sm font-bold uppercase tracking-widest text-brand-400 mb-6">Tax Compliance</h3>
                        <div className="space-y-6">
                            <div className="p-4 rounded-2xl bg-white/5 space-y-2">
                                <p className="text-[10px] text-white/40 uppercase font-bold tracking-widest">Global GST ID (Org)</p>
                                <p className="font-mono text-sm text-white">27AAACH0000Z1Z5</p>
                            </div>
                            <div className="p-4 rounded-2xl bg-white/5 space-y-2">
                                <p className="text-[10px] text-white/40 uppercase font-bold tracking-widest">Chennai Hub VAT</p>
                                <p className="font-mono text-sm text-white">TN-33AABCC1234D</p>
                            </div>

                            <div className="h-px bg-white/5" />

                            <div className="rounded-2xl bg-white/5 p-4 flex items-center gap-3">
                                <div className="h-2 w-2 rounded-full bg-green-500" />
                                <span className="text-xs text-white/60">Compliance Verified - Q1 FY26</span>
                            </div>
                        </div>
                    </div>

                    <div className="glass-panel p-8 rounded-[2rem] flex flex-col items-center justify-center text-center">
                        <div className="h-12 w-12 rounded-2xl bg-white/5 flex items-center justify-center text-white/20 mb-4">
                            <FileText size={24} />
                        </div>
                        <h4 className="text-sm font-bold text-white mb-2">Electronic Data Interchange</h4>
                        <p className="text-[11px] text-white/30 leading-relaxed mb-6">
                            All invoices are automatically synced to your SAP HANA Finance module via the MCP Bridge.
                        </p>
                        <button className="w-full rounded-2xl border border-white/10 py-3 text-xs font-bold text-white hover:bg-white/5 transition-colors">
                            Integration Settings
                        </button>
                    </div>
                </aside>
            </div>
        </div>
    );
}

"use client";

import React from "react";
import { BarChart3, LineChart, PieChart, Activity, Zap, TrendingUp, ShoppingCart, Users, Map } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

export default function AnalyticsPage() {
    const [isMounted, setIsMounted] = React.useState(false);

    React.useEffect(() => {
        setIsMounted(true);
    }, []);

    if (!isMounted) return null;

    return (
        <div className="space-y-8 pb-20" suppressHydrationWarning>
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-3xl bg-brand-500/10 text-brand-400">
                        <BarChart3 size={24} />
                    </div>
                    <div>
                        <h1 className="font-heading text-3xl font-bold tracking-tight text-white">Sourcing Insight</h1>
                        <p className="text-sm text-white/40">Real-time consumption & procurement intelligence</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <select className="rounded-xl border border-white/10 bg-white/5 py-2 px-4 text-xs font-bold text-white focus:outline-none">
                        <option>Last 30 Days</option>
                        <option>Last Quarter</option>
                        <option>Fiscal Year 2026</option>
                    </select>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
                {[
                    { label: "Direct Savings", value: "₹45.2k", trend: "+2.4%", icon: Zap, color: "text-yellow-400" },
                    { label: "Active Orders", value: "84", trend: "12 Pending", icon: ShoppingCart, color: "text-brand-400" },
                    { label: "Lead Time", value: "4.2 Days", trend: "-18% avg", icon: Activity, color: "text-green-400" },
                    { label: "Users Online", value: "128", trend: "Across 4 sites", icon: Users, color: "text-blue-400" },
                ].map((stat, i) => (
                    <div key={i} className="glass-panel p-6 rounded-3xl">
                        <div className={cn("mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-white/5", stat.color)}>
                            <stat.icon size={20} />
                        </div>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-white/30">{stat.label}</p>
                        <h2 className="text-2xl font-bold text-white">{stat.value}</h2>
                        <p className={cn("mt-2 text-[10px] font-bold", stat.trend.includes('-') || stat.trend.includes('avg') ? "text-green-400" : "text-brand-400")}>
                            {stat.trend}
                        </p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                <div className="glass-panel p-8 rounded-[2.5rem] space-y-8">
                    <div className="flex items-center justify-between">
                        <h3 className="font-heading text-lg font-bold text-white">Expenditure Trend</h3>
                        <div className="flex gap-4">
                            <div className="flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-brand-500" />
                                <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest">Planned</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-white/10" />
                                <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest">Actual</span>
                            </div>
                        </div>
                    </div>

                    <div className="relative h-64 w-full">
                        <div className="flex h-full items-end justify-between gap-4 px-2">
                            {[40, 65, 45, 90, 75, 55, 80, 70, 95, 60, 85, 50].map((h, i) => (
                                <div key={i} className="group relative flex-1">
                                    <div
                                        className="w-full rounded-t-lg bg-brand-500/10 group-hover:bg-brand-500/20 transition-all cursor-pointer"
                                        style={{ height: `${h}%` }}
                                    >
                                        <div
                                            className="absolute bottom-0 w-full rounded-t-lg bg-brand-500 shadow-lg shadow-brand-500/40"
                                            style={{ height: `${h * 0.7}%` }}
                                        />
                                    </div>
                                    <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[9px] text-white/20 font-bold uppercase">
                                        M{i + 1}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="glass-panel p-8 rounded-[2.5rem] space-y-8">
                    <h3 className="font-heading text-lg font-bold text-white">Stock Risk Heatmap</h3>
                    <div className="grid grid-cols-5 gap-2">
                        {Array.from({ length: 25 }).map((_, i) => (
                            <div
                                key={i}
                                className={cn(
                                    "aspect-square rounded-xl transition-all hover:scale-105 cursor-help",
                                    i % 7 === 0 ? "bg-red-500/40 border border-red-500/20 shadow-lg shadow-red-500/10" :
                                        i % 4 === 0 ? "bg-orange-500/20 border border-orange-500/10" :
                                            "bg-green-500/10 border border-green-500/5"
                                )}
                            />
                        ))}
                    </div>
                    <div className="flex items-center justify-between pt-4 border-t border-white/5">
                        <div className="flex flex-col">
                            <span className="text-[10px] text-white/30 uppercase font-bold tracking-widest leading-none mb-1">Highest Concentration</span>
                            <span className="text-sm font-bold text-white">Pune Plant Hub A-1</span>
                        </div>
                        <button suppressHydrationWarning className="flex items-center gap-2 rounded-xl bg-white/5 px-4 py-2 text-xs font-bold text-white hover:bg-white/10">
                            <Map size={14} />
                            <span>Geo View</span>
                        </button>
                    </div>
                </div>
            </div>

            <div className="glass-panel rounded-[2.5rem] overflow-hidden">
                <div className="p-8 border-b border-white/5 flex items-center justify-between">
                    <h3 className="font-heading text-lg font-bold text-white">Anomalous Consumptions</h3>
                    <span className="bg-red-500/10 text-red-400 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest">AI Audit Active</span>
                </div>
                <div className="p-0">
                    <table className="w-full text-left">
                        <thead className="text-[10px] text-white/20 uppercase tracking-widest font-bold">
                            <tr className="border-b border-white/5">
                                <th className="px-8 py-4">Category</th>
                                <th className="px-8 py-4">Item</th>
                                <th className="px-8 py-4">Entity</th>
                                <th className="px-8 py-4">Deviation</th>
                                <th className="px-8 py-4">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {[
                                { cat: "Safety Shoes", item: "Safety Shoe - Size 8", site: "Chennai Hub", dev: "+420%", color: "text-red-400" },
                                { cat: "Cleaning", item: "Floor Cleaner Liquid", site: "Pune Hub", dev: "+12%", color: "text-orange-400" },
                                { cat: "Gloves", item: "Nitrile Gloves", site: "Pune Hub", dev: "-5%", color: "text-green-400" },
                            ].map((row, i) => (
                                <tr key={i} className="text-sm hover:bg-white/[0.01]">
                                    <td className="px-8 py-6 text-white/60 font-medium">{row.cat}</td>
                                    <td className="px-8 py-6 text-white font-bold">{row.item}</td>
                                    <td className="px-8 py-6 text-white/40">{row.site}</td>
                                    <td className={cn("px-8 py-6 font-bold", row.color)}>{row.dev}</td>
                                    <td className="px-8 py-6">
                                        <button suppressHydrationWarning className="text-brand-400 text-[10px] font-bold uppercase tracking-widest hover:underline">Investigate</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

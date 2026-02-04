"use client";

import React, { useState, useEffect } from "react";
import { ShieldCheck, Info, Target, Settings2, Lock, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { query } from "@/lib/db";

interface Policy {
    id: string;
    category: string;
    max_auto_value: number;
    allowed_variance_pct: number;
    min_supplier_rating: number;
    is_autonomous_enabled: boolean;
}

export const GuidelinesManager = ({ orgId, className }: { orgId?: string | null; className?: string }) => {
    const [policies, setPolicies] = useState<Policy[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchPolicies = async () => {
            if (!orgId) {
                setIsLoading(false);
                return;
            }
            setIsLoading(true);
            const res = await query<Policy>(`SELECT * FROM sourcing_policies WHERE org_id = '${orgId}'`);
            if (res.success) {
                setPolicies(res.data || []);
            }
            setIsLoading(false);
        };
        fetchPolicies();
    }, [orgId]);

    const displayGuidelines = policies.length > 0 ? policies.map(p => ({
        id: p.id,
        title: `${p.category} Auto-Pilot`,
        desc: `AI triggers and releases POs for ${p.category} within thresholds.`,
        status: p.is_autonomous_enabled ? "Active" : "Paused",
        value: `< ₹${Number(p.max_auto_value).toLocaleString()}`,
        variance: `±${p.allowed_variance_pct}% Tol.`
    })) : [
        { id: "def_1", title: "Global ROP Trigger", desc: "System-wide replenishment check for all materials.", status: "Active", value: "Standard", variance: "±5% Var." },
        { id: "def_2", title: "Verified Source Lock", desc: "Only source from preferred/contracted vendors.", status: "Hard Policy", value: "Verified Only", variance: "Strict" }
    ];

    return (
        <div className={cn("glass-panel flex flex-col h-full rounded-[2rem] overflow-hidden shadow-2xl transition-all hover:shadow-brand-500/10", className)}>
            <div className="p-6 border-b border-white/5 bg-gradient-to-r from-white/[0.02] to-transparent">
                <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                        <ShieldCheck className="text-brand-400" size={18} />
                        <h3 className="text-sm font-bold uppercase tracking-widest text-white">Sourcing Policy</h3>
                    </div>
                    <Settings2 className="text-white/20 hover:text-white/50 cursor-pointer transition-colors" size={16} />
                </div>
                <p className="text-[10px] text-white/40 font-medium">AI AGENT OPERATIONAL BOUNDARIES</p>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                {isLoading ? (
                    <div className="flex items-center justify-center h-40">
                        <Loader2 className="animate-spin text-brand-400" size={24} />
                    </div>
                ) : (
                    displayGuidelines.map((g) => (
                        <div key={g.id} className="group relative p-4 rounded-2xl bg-white/[0.03] border border-white/5 transition-all hover:bg-white/[0.06] hover:border-brand-500/30">
                            <div className="flex justify-between items-start mb-2">
                                <h4 className="text-[11px] font-bold text-white/90 uppercase tracking-wider">{g.title}</h4>
                                <span className={cn(
                                    "text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-tighter",
                                    g.status === "Active" ? "bg-green-500/10 text-green-400" :
                                        g.status === "Paused" ? "bg-orange-500/10 text-orange-400" :
                                            "bg-brand-500/10 text-brand-400"
                                )}>
                                    {g.status}
                                </span>
                            </div>
                            <p className="text-[10px] text-white/40 leading-relaxed mb-3 pr-4">{g.desc}</p>
                            <div className="flex items-center justify-between mt-auto pt-2 border-t border-white/5">
                                <div className="flex items-center gap-1.5 text-white/20">
                                    <Target size={10} />
                                    <span className="text-[9px] font-bold tracking-widest uppercase">{g.variance || "Policy"}</span>
                                </div>
                                <span className="font-mono text-[10px] font-bold text-brand-400 bg-brand-500/5 px-2 py-0.5 rounded-lg border border-brand-500/10">
                                    {g.value}
                                </span>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <div className="p-4 bg-black/40 border-t border-white/5">
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-brand-500/5 border border-brand-500/10">
                    <div className="p-2 bg-brand-500/20 rounded-xl">
                        <Lock className="text-brand-400" size={14} />
                    </div>
                    <div>
                        <p className="text-[10px] font-bold text-white mb-0.5 uppercase tracking-wide">Governance Guardrails</p>
                        <p className="text-[9px] text-white/40">Policy is locked by System Admin. Emergency override available.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

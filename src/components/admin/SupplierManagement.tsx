"use client";

import React, { useState, useEffect } from "react";
import {
    Search,
    Plus,
    Mail,
    Phone,
    MapPin,
    Star,
    MoreVertical,
    ExternalLink,
    Clock,
    CheckCircle2
} from "lucide-react";
import { query } from "@/lib/db";
import { cn } from "@/lib/utils";

interface Supplier {
    id: string;
    name: string;
    email: string;
    phone: string;
    address: string;
    rating: number;
    created_at: string;
}

interface SupplierManagementProps {
    readOnly?: boolean;
}

export const SupplierManagement = ({ readOnly = false }: SupplierManagementProps) => {
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newSupplier, setNewSupplier] = useState({ name: "", email: "", phone: "", address: "" });

    const fetchSuppliers = async () => {
        setIsLoading(true);
        const res = await query<Supplier>("SELECT * FROM suppliers ORDER BY name ASC");
        if (res.success) setSuppliers(res.data || []);
        setIsLoading(false);
    };

    const handleCreate = async () => {
        if (!newSupplier.name || !newSupplier.email) return;
        const sql = `INSERT INTO suppliers (name, email, phone, address) VALUES ('${newSupplier.name}', '${newSupplier.email}', '${newSupplier.phone}', '${newSupplier.address}')`;
        const res = await query(sql);
        if (res.success) {
            setIsModalOpen(false);
            setNewSupplier({ name: "", email: "", phone: "", address: "" });
            fetchSuppliers();
        } else {
            alert("Failed to add supplier: " + res.error);
        }
    };

    useEffect(() => {
        fetchSuppliers();
    }, []);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-xl font-bold text-white">Aggregator Ecosystem <span className="text-white/20 font-light ml-2">Supplier Network</span></h3>
                    <p className="text-xs text-white/40">Manage verified vendors and their fulfillment performance</p>
                </div>
                {!readOnly && (
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white shadow-xl shadow-brand-500/20 active:scale-95 transition-all"
                    >
                        <Plus size={14} />
                        <span>Onboard Supplier</span>
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {suppliers.map((s) => (
                    <div key={s.id} className="glass-panel group relative overflow-hidden p-6 transition-all hover:border-brand-500/30">
                        <div className="flex items-start justify-between mb-4">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 text-white/40 group-hover:bg-brand-500/10 group-hover:text-brand-400 transition-colors font-bold text-xl uppercase italic">
                                {s.name.substring(0, 1)}
                            </div>
                            <div className="flex items-center gap-1 text-amber-400">
                                <Star size={12} fill="currentColor" />
                                <span className="text-xs font-bold">{s.rating || "4.8"}</span>
                            </div>
                        </div>

                        <h4 className="text-lg font-bold text-white mb-4 uppercase">{s.name}</h4>

                        <div className="space-y-3">
                            <div className="flex items-center gap-2 text-white/40">
                                <Mail size={12} />
                                <span className="text-[10px] font-medium">{s.email}</span>
                            </div>
                            <div className="flex items-center gap-2 text-white/40">
                                <Phone size={12} />
                                <span className="text-[10px] font-medium">{s.phone || "N/A"}</span>
                            </div>
                        </div>

                        <div className="mt-6 pt-6 border-t border-white/5 flex items-center justify-between">
                            <div className="flex items-center gap-1.5 text-green-400">
                                <CheckCircle2 size={12} />
                                <span className="text-[9px] font-bold uppercase tracking-widest">Verified Vendor</span>
                            </div>
                            <button className="text-white/20 hover:text-white"><MoreVertical size={16} /></button>
                        </div>
                    </div>
                ))}

                {suppliers.length === 0 && !isLoading && (
                    <div className="col-span-full p-12 text-center border border-dashed border-white/5 rounded-[2.5rem]">
                        <p className="text-white/20 font-bold uppercase tracking-widest text-xs">No suppliers onboarded yet</p>
                    </div>
                )}
            </div>

            {/* Simple Modal for Demo */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
                    <div className="glass-panel w-full max-w-md p-8 rounded-[2.5rem] space-y-6">
                        <h4 className="text-xl font-bold text-white">Onboard New Supplier</h4>
                        <div className="space-y-4">
                            <input
                                placeholder="Company Name"
                                value={newSupplier.name}
                                onChange={e => setNewSupplier({ ...newSupplier, name: e.target.value })}
                                className="w-full rounded-xl bg-white/5 border border-white/10 p-3 text-sm text-white outline-none focus:border-brand-500"
                            />
                            <input
                                placeholder="Business Email"
                                value={newSupplier.email}
                                onChange={e => setNewSupplier({ ...newSupplier, email: e.target.value })}
                                className="w-full rounded-xl bg-white/5 border border-white/10 p-3 text-sm text-white outline-none focus:border-brand-500"
                            />
                            <input
                                placeholder="Contact Phone"
                                value={newSupplier.phone}
                                onChange={e => setNewSupplier({ ...newSupplier, phone: e.target.value })}
                                className="w-full rounded-xl bg-white/5 border border-white/10 p-3 text-sm text-white outline-none focus:border-brand-500"
                            />
                        </div>
                        <div className="flex gap-3 pt-4">
                            <button onClick={() => setIsModalOpen(false)} className="flex-1 py-3 text-sm font-bold text-white/40 hover:text-white transition-colors">Cancel</button>
                            <button onClick={handleCreate} className="flex-1 premium-gradient rounded-xl py-3 text-sm font-bold text-white shadow-lg shadow-brand-500/20 active:scale-95 transition-transform">Save Supplier</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

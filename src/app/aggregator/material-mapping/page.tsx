"use client";

import React, { useState, useEffect } from "react";
import {
    Package,
    Link2,
    Search,
    CheckCircle2,
    AlertCircle,
    Loader2,
    ChevronDown,
    FileText,
    X,
    Save
} from "lucide-react";
import { cn } from "@/lib/utils";
import { query } from "@/lib/db";
import { motion, AnimatePresence } from "framer-motion";

interface Material {
    id: string;
    material_code: string;
    description: string;
    category: string;
    base_price: number;
    preferred_supplier_id: string | null;
    vendor_name: string | null;
    has_contract: boolean;
    contracted_price: number | null;
}

interface Vendor {
    id: string;
    name: string;
    email: string;
    has_active_contract: boolean;
}

export default function MaterialMappingPage() {
    const [materials, setMaterials] = useState<Material[]>([]);
    const [vendors, setVendors] = useState<Vendor[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [editingId, setEditingId] = useState<string | null>(null);
    const [selectedVendor, setSelectedVendor] = useState<string>("");
    const [isSaving, setIsSaving] = useState(false);
    const [filter, setFilter] = useState<"all" | "mapped" | "unmapped">("all");
    const [stats, setStats] = useState({ total: 0, mapped: 0, unmapped: 0, withContract: 0 });

    const fetchVendors = async () => {
        const res = await query<any>(`
            SELECT DISTINCT ON (s.id)
                s.id, 
                s.name, 
                s.email,
                CASE WHEN vc.id IS NOT NULL THEN true ELSE false END as has_active_contract
            FROM suppliers s
            LEFT JOIN vendor_contracts vc ON vc.vendor_id = s.id 
                AND vc.status = 'ACTIVE'
                AND vc.start_date <= CURRENT_DATE
                AND vc.end_date >= CURRENT_DATE
            ORDER BY s.id, s.name
        `);
        if (res.success && res.data) {
            // Deduplicate vendors by id (safety measure)
            const uniqueVendors = res.data.reduce((acc: Vendor[], vendor: Vendor) => {
                if (!acc.find(v => v.id === vendor.id)) {
                    acc.push(vendor);
                }
                return acc;
            }, []);
            // Sort by name for display
            uniqueVendors.sort((a: Vendor, b: Vendor) => a.name.localeCompare(b.name));
            setVendors(uniqueVendors);
        }
    };

    const fetchMaterials = async () => {
        setIsLoading(true);
        const res = await query<Material>(`
            SELECT DISTINCT ON (p.id)
                p.id,
                p.material_code,
                p.description,
                p.category,
                p.base_price,
                p.preferred_supplier_id,
                s.name as vendor_name,
                CASE WHEN vc.id IS NOT NULL THEN true ELSE false END as has_contract,
                cli.contracted_price
            FROM products p
            LEFT JOIN suppliers s ON p.preferred_supplier_id = s.id
            LEFT JOIN vendor_contracts vc ON vc.vendor_id = s.id 
                AND vc.status = 'ACTIVE'
                AND vc.start_date <= CURRENT_DATE
                AND vc.end_date >= CURRENT_DATE
            LEFT JOIN contract_line_items cli ON cli.contract_id = vc.id AND cli.product_id = p.id
            ORDER BY p.id, p.material_code
        `);
        if (res.success) {
            const data = res.data || [];
            setMaterials(data);

            const mapped = data.filter(m => m.preferred_supplier_id);
            const withContract = data.filter(m => m.has_contract);

            setStats({
                total: data.length,
                mapped: mapped.length,
                unmapped: data.length - mapped.length,
                withContract: withContract.length
            });
        }
        setIsLoading(false);
    };

    useEffect(() => {
        fetchVendors();
        fetchMaterials();
    }, []);

    const handleEditClick = (material: Material) => {
        setEditingId(material.id);
        setSelectedVendor(material.preferred_supplier_id || "");
    };

    const handleSave = async (materialId: string) => {
        setIsSaving(true);

        const vendorValue = selectedVendor || null;

        await query(`
            UPDATE products 
            SET preferred_supplier_id = ${vendorValue ? `'${vendorValue}'` : 'NULL'}
            WHERE id = '${materialId}'
        `);

        setEditingId(null);
        setSelectedVendor("");
        await fetchMaterials();
        setIsSaving(false);
    };

    const handleCancel = () => {
        setEditingId(null);
        setSelectedVendor("");
    };

    const filteredMaterials = materials.filter(material => {
        const matchesSearch =
            material.material_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            material.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            material.vendor_name?.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesFilter =
            filter === "all" ? true :
                filter === "mapped" ? material.preferred_supplier_id !== null :
                    filter === "unmapped" ? material.preferred_supplier_id === null : true;

        return matchesSearch && matchesFilter;
    });

    return (
        <div className="space-y-8 pb-20">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="font-heading text-3xl font-bold tracking-tight text-white">Material-Vendor Mapping</h1>
                    <p className="text-white/40">Assign preferred vendors to materials for automated PO routing</p>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="glass-panel rounded-2xl p-5">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5">
                            <Package size={20} className="text-white/40" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-2xl font-bold text-white">{stats.total}</span>
                            <span className="text-[10px] font-bold uppercase tracking-widest text-white/30">Total Materials</span>
                        </div>
                    </div>
                </div>
                <div className="glass-panel rounded-2xl p-5">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-500/10">
                            <CheckCircle2 size={20} className="text-green-400" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-2xl font-bold text-white">{stats.mapped}</span>
                            <span className="text-[10px] font-bold uppercase tracking-widest text-white/30">Mapped</span>
                        </div>
                    </div>
                </div>
                <div className="glass-panel rounded-2xl p-5">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
                            <AlertCircle size={20} className="text-amber-400" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-2xl font-bold text-white">{stats.unmapped}</span>
                            <span className="text-[10px] font-bold uppercase tracking-widest text-white/30">Unmapped</span>
                        </div>
                    </div>
                </div>
                <div className="glass-panel rounded-2xl p-5">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/10">
                            <FileText size={20} className="text-brand-400" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-2xl font-bold text-white">{stats.withContract}</span>
                            <span className="text-[10px] font-bold uppercase tracking-widest text-white/30">With Contract</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Search and Filter */}
            <div className="flex items-center gap-4">
                <div className="relative flex-1">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                    <input
                        type="text"
                        placeholder="Search materials..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full rounded-xl bg-white/5 border border-white/10 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-brand-500/50"
                        suppressHydrationWarning
                    />
                </div>
                <div className="flex items-center gap-2 p-1 rounded-xl bg-white/5 border border-white/10">
                    {["all", "mapped", "unmapped"].map((f) => (
                        <button
                            key={f}
                            onClick={() => setFilter(f as any)}
                            className={cn(
                                "rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-widest transition-colors",
                                filter === f ? "bg-white/10 text-white" : "text-white/40 hover:text-white/60"
                            )}
                            suppressHydrationWarning
                        >
                            {f}
                        </button>
                    ))}
                </div>
            </div>

            {/* Materials Table */}
            <div className="glass-panel rounded-3xl overflow-hidden">
                <table className="w-full">
                    <thead>
                        <tr className="border-b border-white/5 bg-white/[0.02]">
                            <th className="px-6 py-4 text-left text-[10px] font-bold uppercase tracking-widest text-white/40">Material Code</th>
                            <th className="px-6 py-4 text-left text-[10px] font-bold uppercase tracking-widest text-white/40">Description</th>
                            <th className="px-6 py-4 text-left text-[10px] font-bold uppercase tracking-widest text-white/40">Category</th>
                            <th className="px-6 py-4 text-left text-[10px] font-bold uppercase tracking-widest text-white/40">Base Price</th>
                            <th className="px-6 py-4 text-left text-[10px] font-bold uppercase tracking-widest text-white/40">Preferred Vendor</th>
                            <th className="px-6 py-4 text-left text-[10px] font-bold uppercase tracking-widest text-white/40">Contract Price</th>
                            <th className="px-6 py-4 text-left text-[10px] font-bold uppercase tracking-widest text-white/40">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        <AnimatePresence>
                            {filteredMaterials.map((material, i) => (
                                <motion.tr
                                    key={material.id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.02 }}
                                    className="border-b border-white/5 hover:bg-white/[0.02] transition-colors"
                                >
                                    <td className="px-6 py-4">
                                        <span className="text-sm font-mono font-bold text-white">{material.material_code}</span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="text-sm text-white/80">{material.description}</span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="text-xs text-white/60 bg-white/5 px-2 py-1 rounded-lg">{material.category || 'General'}</span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="text-sm font-bold text-white">₹{Number(material.base_price || 0).toLocaleString()}</span>
                                    </td>
                                    <td className="px-6 py-4">
                                        {editingId === material.id ? (
                                            <div className="relative">
                                                <select
                                                    value={selectedVendor}
                                                    onChange={(e) => setSelectedVendor(e.target.value)}
                                                    className="w-full appearance-none rounded-lg bg-white/10 border border-white/20 px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                                                >
                                                    <option value="" className="bg-[#1a1a1a]">-- No Vendor --</option>
                                                    {vendors.map((v) => (
                                                        <option key={v.id} value={v.id} className="bg-[#1a1a1a]">
                                                            {v.name} {v.has_active_contract ? '(Contract)' : ''}
                                                        </option>
                                                    ))}
                                                </select>
                                                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" />
                                            </div>
                                        ) : material.vendor_name ? (
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm text-white/80">{material.vendor_name}</span>
                                                {material.has_contract && (
                                                    <span className="text-[10px] bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                                                        <FileText size={10} /> Contract
                                                    </span>
                                                )}
                                            </div>
                                        ) : (
                                            <span className="text-sm text-amber-400 flex items-center gap-1">
                                                <AlertCircle size={14} /> Not Mapped
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">
                                        {material.contracted_price ? (
                                            <span className="text-sm font-bold text-green-400">₹{Number(material.contracted_price).toLocaleString()}</span>
                                        ) : (
                                            <span className="text-sm text-white/30">—</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">
                                        {editingId === material.id ? (
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => handleSave(material.id)}
                                                    disabled={isSaving}
                                                    className="flex items-center gap-1 rounded-lg bg-green-500/20 text-green-400 px-3 py-1.5 text-xs font-bold hover:bg-green-500/30 transition-colors disabled:opacity-50"
                                                >
                                                    {isSaving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                                                    Save
                                                </button>
                                                <button
                                                    onClick={handleCancel}
                                                    className="flex items-center gap-1 rounded-lg bg-white/5 text-white/60 px-3 py-1.5 text-xs font-bold hover:bg-white/10 transition-colors"
                                                >
                                                    <X size={12} />
                                                    Cancel
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                onClick={() => handleEditClick(material)}
                                                className="flex items-center gap-1 rounded-lg bg-white/5 text-white/60 px-3 py-1.5 text-xs font-bold hover:bg-white/10 transition-colors"
                                            >
                                                <Link2 size={12} />
                                                {material.vendor_name ? 'Change' : 'Assign'}
                                            </button>
                                        )}
                                    </td>
                                </motion.tr>
                            ))}
                        </AnimatePresence>
                        {filteredMaterials.length === 0 && !isLoading && (
                            <tr>
                                <td colSpan={7} className="px-6 py-16 text-center">
                                    <Package size={48} className="mx-auto mb-4 text-white/10" />
                                    <h3 className="text-lg font-bold text-white/60">No materials found</h3>
                                    <p className="text-sm text-white/30">Try adjusting your search or filter.</p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

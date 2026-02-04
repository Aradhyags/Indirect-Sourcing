"use client";

import React, { useState, useEffect } from "react";
import { Building2, Store, Briefcase, ChevronRight, MoreVertical, Plus, CheckCircle2, Globe, X, LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { query } from "@/lib/db";

export interface Entity {
    id: string;
    name: string;
    entityCode: string;
    type: 'PLANT' | 'WAREHOUSE' | 'OFFICE';
    location: string;
    address: string;
    street?: string;
    area?: string;
    city?: string;
    state?: string;
    pin?: string;
    phone?: string;
    email?: string;
    gstNumber?: string;
    isIndependent: boolean;
    billTo: string;
    shipTo: string;
}

export const EntityCard = ({ entity, onEdit, orgId, showManageButton = true }: { entity: Entity; onEdit: (entity: Entity) => void; orgId?: string; showManageButton?: boolean }) => {
    const Icon = entity.type === 'PLANT' ? Building2 : entity.type === 'WAREHOUSE' ? Store : Briefcase;

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel group flex items-center justify-between p-5 rounded-3xl"
        >
            <div className="flex items-center gap-4">
                <div className={cn(
                    "flex h-12 w-12 items-center justify-center rounded-2xl transition-colors",
                    entity.type === 'PLANT' ? "bg-brand-500/10 text-brand-400" :
                        entity.type === 'WAREHOUSE' ? "bg-amber-500/10 text-amber-400" :
                            "bg-blue-500/10 text-blue-400"
                )}>
                    <Icon size={24} />
                </div>
                <div>
                    <div className="flex items-center gap-2">
                        <h4 className="font-bold text-white text-sm">{entity.name}</h4>
                        <span className="rounded-full bg-white/5 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-white/40">
                            {entity.type}
                        </span>
                        {entity.entityCode && (
                            <span className="rounded-md bg-brand-500/20 px-1.5 py-0.5 text-[9px] font-mono text-brand-400 border border-brand-500/10">
                                {entity.entityCode}
                            </span>
                        )}
                    </div>
                    <p className="text-[11px] text-white/30">{entity.location}</p>
                </div>
            </div>

            <div className="flex items-center gap-6">
                <div className="hidden md:flex flex-col text-right">
                    <span className="text-[9px] uppercase tracking-widest text-white/20">Independent Sourcing</span>
                    <span className={cn("text-[10px] font-bold", entity.isIndependent ? "text-green-400" : "text-white/40")}>
                        {entity.isIndependent ? "Enabled" : "Disabled"}
                    </span>
                </div>

                <div className="h-8 w-px bg-white/5" />

                <div className="flex items-center gap-2">
                    <Link
                        href={`/inventory?orgId=${orgId}&entityId=${entity.id}`}
                        className="flex items-center gap-1 rounded-lg bg-brand-500/10 px-3 py-1.5 text-[10px] font-bold text-brand-400 hover:bg-brand-500 hover:text-white transition-all"
                    >
                        <LayoutDashboard size={12} />
                        <span>View KPIs</span>
                    </Link>
                    {showManageButton && (
                        <button
                            onClick={() => onEdit(entity)}
                            className="rounded-lg bg-white/5 px-3 py-1.5 text-[10px] font-bold text-white/60 hover:bg-white/10"
                        >
                            Edit
                        </button>
                    )}
                    <button className="p-2 text-white/20 hover:text-white"><MoreVertical size={16} /></button>
                </div>
            </div>
        </motion.div>
    );
};

interface EntityModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: () => void;
    entity?: Entity | null;
    warehouses: Entity[];
    defaultType?: 'PLANT' | 'WAREHOUSE' | 'OFFICE';
    orgId?: string;
}

export const EntityModal = ({ isOpen, onClose, onSave, entity, warehouses, defaultType, orgId }: EntityModalProps) => {
    const [isSaving, setIsSaving] = useState(false);
    const [formData, setFormData] = useState<Partial<Entity>>({
        name: "",
        type: "PLANT",
        location: "",
        address: "",
        isIndependent: true,
        billTo: "Parent Org",
        shipTo: "WH-Central-01 (Primary)"
    });

    useEffect(() => {
        if (entity) {
            setFormData(entity);
        } else {
            setFormData({
                name: "",
                entityCode: "", // Added this
                type: defaultType || "PLANT",
                location: "",
                address: "",
                isIndependent: true,
                billTo: "Parent Org",
                shipTo: "WH-Central-01 (Primary)"
            });
        }
    }, [entity, isOpen, defaultType]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-panel w-full max-w-2xl rounded-[2.5rem] p-8 overflow-hidden relative"
            >
                <div className="absolute top-6 right-8">
                    <button onClick={onClose} className="p-2 rounded-xl bg-white/5 text-white/20 hover:text-white transition-colors">
                        <X size={18} />
                    </button>
                </div>

                <div className="mb-8">
                    <h2 className="text-2xl font-bold text-white tracking-tight">{entity ? "Edit Entity" : "Setup New Entity"}</h2>
                    <p className="text-sm text-white/40">
                        {entity ? `Configure details for ${entity.name}` : "Define a new plant, warehouse, or office in your hierarchy."}
                    </p>
                </div>

                <div className="space-y-6">
                    <div className="grid grid-cols-3 gap-4">
                        <div className="col-span-1 space-y-2">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Entity Name</label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="e.g. Pune Assembly Hub"
                                className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white focus:border-brand-500/50 outline-none"
                            />
                        </div>
                        <div className="col-span-1 space-y-2">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Site Code</label>
                            <input
                                type="text"
                                value={formData.entityCode}
                                onChange={(e) => setFormData({ ...formData, entityCode: e.target.value })}
                                placeholder="e.g. PLANT_001"
                                className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-brand-400 font-mono focus:border-brand-500/50 outline-none"
                            />
                        </div>
                        <div className="col-span-1 space-y-2">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Type</label>
                            <select
                                value={formData.type}
                                onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                                className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white focus:border-brand-500/50 outline-none appearance-none"
                            >
                                <option>PLANT</option>
                                <option>WAREHOUSE</option>
                                <option>OFFICE</option>
                            </select>
                        </div>
                    </div>

                    {/* Address Section */}
                    <div className="space-y-4 rounded-3xl bg-white/5 p-6 border border-white/5">
                        <h3 className="text-xs font-bold uppercase tracking-widest text-brand-400">Physical Address</h3>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-white/40">Street / Building</label>
                                <input
                                    type="text"
                                    value={formData.street || ""}
                                    onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                                    placeholder="e.g., Plot 12, MIDC Industrial Area"
                                    className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white outline-none"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-white/40">Area / Locality</label>
                                <input
                                    type="text"
                                    value={formData.area || ""}
                                    onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                                    placeholder="e.g., Chakan Phase 2"
                                    className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white outline-none"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-4 gap-4">
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-white/40">City</label>
                                <input
                                    type="text"
                                    value={formData.city || ""}
                                    onChange={(e) => setFormData({ ...formData, city: e.target.value, location: `${e.target.value}, ${formData.state || ""}` })}
                                    placeholder="e.g., Pune"
                                    className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white outline-none"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-white/40">State</label>
                                <input
                                    type="text"
                                    value={formData.state || ""}
                                    onChange={(e) => setFormData({ ...formData, state: e.target.value, location: `${formData.city || ""}, ${e.target.value}` })}
                                    placeholder="e.g., Maharashtra"
                                    className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white outline-none"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-white/40">PIN Code</label>
                                <input
                                    type="text"
                                    value={formData.pin || ""}
                                    onChange={(e) => setFormData({ ...formData, pin: e.target.value })}
                                    placeholder="e.g., 410501"
                                    className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white outline-none"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-white/40">GST Number</label>
                                <input
                                    type="text"
                                    value={formData.gstNumber || ""}
                                    onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value.toUpperCase() })}
                                    placeholder="e.g., 27AAACT1234D1Z5"
                                    className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white font-mono outline-none"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-white/40">Contact Phone</label>
                                <input
                                    type="text"
                                    value={formData.phone || ""}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    placeholder="e.g., +91-20-12345678"
                                    className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white outline-none"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-white/40">Contact Email</label>
                                <input
                                    type="email"
                                    value={formData.email || ""}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    placeholder="e.g., plant.manager@company.com"
                                    className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4 rounded-3xl bg-white/5 p-6 border border-white/5">
                        <h3 className="text-xs font-bold uppercase tracking-widest text-brand-400">Logistics Routing</h3>
                        <div className="grid grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-white/40">Bill-To Configuration</label>
                                <div className="flex flex-col gap-2">
                                    <label className="flex items-center gap-2 cursor-pointer group">
                                        <input
                                            type="radio"
                                            name="billto"
                                            value="Parent Org"
                                            checked={formData.billTo === "Parent Org"}
                                            onChange={(e) => setFormData({ ...formData, billTo: e.target.value })}
                                            className="accent-brand-500"
                                        />
                                        <span className="text-xs text-white/60 group-hover:text-white">Bill to Parent Org</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer group">
                                        <input
                                            type="radio"
                                            name="billto"
                                            value="Self"
                                            checked={formData.billTo === "Self"}
                                            onChange={(e) => setFormData({ ...formData, billTo: e.target.value })}
                                            className="accent-brand-500"
                                        />
                                        <span className="text-xs text-white/60 group-hover:text-white">Self-Billing (Entity)</span>
                                    </label>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-white/40">Default Ship-To WH</label>
                                <select
                                    value={formData.shipTo}
                                    onChange={(e) => setFormData({ ...formData, shipTo: e.target.value })}
                                    className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white outline-none"
                                >
                                    {warehouses.map(wh => (
                                        <option key={wh.id} value={wh.name}>{wh.name} ({wh.location})</option>
                                    ))}
                                    <option value="Self">Self-Shipping (Direct to Address)</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <div
                        onClick={() => setFormData({ ...formData, isIndependent: !formData.isIndependent })}
                        className="flex items-center justify-between p-4 rounded-2xl bg-brand-500/5 border border-brand-500/10 cursor-pointer transition-colors hover:bg-brand-500/10"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500/20 text-brand-400">
                                <Globe size={16} />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-xs font-bold text-white">Independent Sourcing</span>
                                <span className="text-[10px] text-white/30">Allow this entity to trigger its own POs</span>
                            </div>
                        </div>
                        <div className={cn(
                            "h-5 w-10 rounded-full transition-colors relative cursor-pointer",
                            formData.isIndependent ? "bg-brand-500" : "bg-white/10"
                        )}>
                            <div className={cn(
                                "absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all shadow-sm",
                                formData.isIndependent ? "right-0.5" : "left-0.5"
                            )} />
                        </div>
                    </div>

                    <div className="flex gap-4 pt-4">
                        <button onClick={onClose} disabled={isSaving} className="flex-1 rounded-2xl bg-white/5 py-4 text-sm font-bold text-white/40 hover:bg-white/10 hover:text-white">Cancel</button>
                        <button
                            onClick={async () => {
                                setIsSaving(true);
                                // Use the passed orgId - required for entity creation
                                if (!orgId) {
                                    alert("No organization selected. Please select an organization first.");
                                    setIsSaving(false);
                                    return;
                                }

                                const safeName = (formData.name || "").replace(/'/g, "''");
                                const safeStreet = (formData.street || "").replace(/'/g, "''");
                                const safeArea = (formData.area || "").replace(/'/g, "''");
                                const safeCity = (formData.city || "").replace(/'/g, "''");
                                const safeState = (formData.state || "").replace(/'/g, "''");
                                const safeLocation = (formData.location || `${safeCity}, ${safeState}`).replace(/'/g, "''");

                                let sql = "";
                                if (entity?.id) {
                                    sql = `UPDATE entities SET 
                                        name = '${safeName}', 
                                        entity_code = '${(formData.entityCode || "").replace(/'/g, "''")}',
                                        type = '${formData.type}', 
                                        street = '${safeStreet}',
                                        area = '${safeArea}',
                                        city = '${safeCity}',
                                        state = '${safeState}',
                                        pin = '${formData.pin || ""}',
                                        city_region = '${safeLocation}', 
                                        phone = '${formData.phone || ""}',
                                        email = '${formData.email || ""}',
                                        gst_number = '${formData.gstNumber || ""}',
                                        is_sourcing_independent = ${formData.isIndependent}
                                        WHERE id = '${entity.id}'`;
                                } else {
                                    sql = `INSERT INTO entities (org_id, name, entity_code, type, street, area, city, state, pin, city_region, phone, email, gst_number, is_sourcing_independent) 
                                           VALUES ('${orgId}', '${safeName}', '${(formData.entityCode || "").replace(/'/g, "''")}', '${formData.type}', '${safeStreet}', '${safeArea}', '${safeCity}', '${safeState}', '${formData.pin || ""}', '${safeLocation}', '${formData.phone || ""}', '${formData.email || ""}', '${formData.gstNumber || ""}', ${formData.isIndependent})`;
                                }

                                const res = await query(sql);
                                if (res.success) {
                                    onSave();
                                } else {
                                    alert("Save failed: " + res.error);
                                }
                                setIsSaving(false);
                            }}
                            disabled={isSaving || !formData.name}
                            className="flex-[2] rounded-2xl bg-brand-500 py-4 text-sm font-bold text-white shadow-xl shadow-brand-500/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
                        >
                            {isSaving ? "Saving..." : (entity ? "Save Changes" : "Create Entity")}
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

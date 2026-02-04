"use client";

import React, { useState } from "react";
import { X, Building2 } from "lucide-react";
import { motion } from "framer-motion";
import { query } from "@/lib/db";

interface OrganizationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: () => void;
}

export const OrganizationModal = ({ isOpen, onClose, onSave }: OrganizationModalProps) => {
    const [isSaving, setIsSaving] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        street: "",
        area: "",
        city: "",
        state: "",
        pin: "",
        country: "India",
        phone: "",
        email: "",
        gstNumber: "",
        taxId: ""
    });

    if (!isOpen) return null;

    const handleSave = async () => {
        if (!formData.name) {
            alert("Organization name is required");
            return;
        }
        setIsSaving(true);

        const safeName = formData.name.replace(/'/g, "''");
        const safeStreet = formData.street.replace(/'/g, "''");
        const safeArea = formData.area.replace(/'/g, "''");
        const safeCity = formData.city.replace(/'/g, "''");
        const safeState = formData.state.replace(/'/g, "''");

        const sql = `
            INSERT INTO organizations (id, name, street, area, city, state, pin, country, phone, email, gst_number, tax_id)
            VALUES (
                gen_random_uuid(),
                '${safeName}',
                '${safeStreet}',
                '${safeArea}',
                '${safeCity}',
                '${safeState}',
                '${formData.pin}',
                '${formData.country}',
                '${formData.phone}',
                '${formData.email}',
                '${formData.gstNumber}',
                '${formData.taxId}'
            )
            RETURNING id
        `;

        const res = await query(sql);
        if (res.success) {
            onSave();
            onClose();
            setFormData({
                name: "", street: "", area: "", city: "", state: "", pin: "",
                country: "India", phone: "", email: "", gstNumber: "", taxId: ""
            });
        } else {
            alert("Failed: " + res.error);
        }
        setIsSaving(false);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-panel w-full max-w-3xl rounded-[2.5rem] p-8 overflow-hidden relative max-h-[90vh] overflow-y-auto"
            >
                <div className="absolute top-6 right-8">
                    <button onClick={onClose} className="p-2 rounded-xl bg-white/5 text-white/20 hover:text-white transition-colors">
                        <X size={18} />
                    </button>
                </div>

                <div className="mb-8 flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-400">
                        <Building2 size={24} />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-white tracking-tight">Add New Organization</h2>
                        <p className="text-sm text-white/40">Create a new client organization on the platform</p>
                    </div>
                </div>

                <div className="space-y-6">
                    {/* Organization Name */}
                    <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Organization Name *</label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="e.g., Tata Motors Ltd"
                            className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white focus:border-brand-500/50 outline-none"
                        />
                    </div>

                    {/* Address Section */}
                    <div className="space-y-4 rounded-3xl bg-white/5 p-6 border border-white/5">
                        <h3 className="text-xs font-bold uppercase tracking-widest text-brand-400">Registered Address</h3>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-white/40">Street / Building</label>
                                <input
                                    type="text"
                                    value={formData.street}
                                    onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                                    placeholder="e.g., Bombay House, 24 Homi Mody Street"
                                    className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white outline-none"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-white/40">Area / Locality</label>
                                <input
                                    type="text"
                                    value={formData.area}
                                    onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                                    placeholder="e.g., Fort"
                                    className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white outline-none"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-4 gap-4">
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-white/40">City</label>
                                <input
                                    type="text"
                                    value={formData.city}
                                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                    placeholder="e.g., Mumbai"
                                    className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white outline-none"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-white/40">State</label>
                                <input
                                    type="text"
                                    value={formData.state}
                                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                                    placeholder="e.g., Maharashtra"
                                    className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white outline-none"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-white/40">PIN Code</label>
                                <input
                                    type="text"
                                    value={formData.pin}
                                    onChange={(e) => setFormData({ ...formData, pin: e.target.value })}
                                    placeholder="e.g., 400001"
                                    className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white outline-none"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-white/40">Country</label>
                                <input
                                    type="text"
                                    value={formData.country}
                                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                                    className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Tax & GST Section */}
                    <div className="space-y-4 rounded-3xl bg-white/5 p-6 border border-white/5">
                        <h3 className="text-xs font-bold uppercase tracking-widest text-brand-400">Tax Information</h3>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-white/40">GST Number</label>
                                <input
                                    type="text"
                                    value={formData.gstNumber}
                                    onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value.toUpperCase() })}
                                    placeholder="e.g., 27AAACT1234D1Z5"
                                    className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white font-mono outline-none"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-white/40">PAN / Tax ID</label>
                                <input
                                    type="text"
                                    value={formData.taxId}
                                    onChange={(e) => setFormData({ ...formData, taxId: e.target.value.toUpperCase() })}
                                    placeholder="e.g., AAACT1234D"
                                    className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white font-mono outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Contact Section */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Contact Phone</label>
                            <input
                                type="text"
                                value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                placeholder="e.g., +91-22-66658282"
                                className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white focus:border-brand-500/50 outline-none"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Contact Email</label>
                            <input
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                placeholder="e.g., procurement@tatamotors.com"
                                className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white focus:border-brand-500/50 outline-none"
                            />
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-4 pt-4">
                        <button onClick={onClose} disabled={isSaving} className="flex-1 rounded-2xl bg-white/5 py-4 text-sm font-bold text-white/40 hover:bg-white/10 hover:text-white">
                            Cancel
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={isSaving || !formData.name}
                            className="flex-[2] rounded-2xl bg-brand-500 py-4 text-sm font-bold text-white shadow-xl shadow-brand-500/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
                        >
                            {isSaving ? "Creating..." : "Create Organization"}
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

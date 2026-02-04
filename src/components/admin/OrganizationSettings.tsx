"use client";

import React, { useState, useEffect } from "react";
import { Building2, Globe, CreditCard, Clock, Save, CheckCircle2, AlertCircle, MapPin, Hash, Zap } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { query } from "@/lib/db";

interface OrgSettingsProps {
    orgId?: string;
}

export const OrganizationSettings = ({ orgId }: OrgSettingsProps) => {
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        taxId: "",
        billingAddress: "",
        currency: "INR",
        timezone: "Asia/Kolkata",
        autoReleaseEnabled: false
    });

    useEffect(() => {
        if (orgId) {
            fetchSettings();
        }
    }, [orgId]);

    const fetchSettings = async () => {
        setIsLoading(true);
        const res = await query<any>(`SELECT * FROM organizations WHERE id = '${orgId}'`);
        if (res.success && res.data?.[0]) {
            const org = res.data[0];
            setFormData({
                name: org.name || "",
                taxId: org.tax_id || "",
                billingAddress: org.billing_address || "",
                currency: org.currency || "INR",
                timezone: org.timezone || "Asia/Kolkata",
                autoReleaseEnabled: false // This could be another field later
            });
        }
        setIsLoading(false);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);

        const sql = `UPDATE organizations SET 
            name = '${formData.name.replace(/'/g, "''")}',
            tax_id = '${formData.taxId.replace(/'/g, "''")}',
            billing_address = '${formData.billingAddress.replace(/'/g, "''")}',
            currency = '${formData.currency}',
            timezone = '${formData.timezone}'
            WHERE id = '${orgId}'`;

        try {
            const res = await query(sql);
            if (res.success) {
                setShowSuccess(true);
                setTimeout(() => setShowSuccess(false), 3000);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center p-20">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500/20 border-t-brand-500" />
            </div>
        );
    }

    return (
        <form onSubmit={handleSave} className="space-y-8 pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Profile Section */}
                <div className="space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="h-8 w-8 rounded-xl bg-brand-500/10 flex items-center justify-center text-brand-400">
                            <Building2 size={18} />
                        </div>
                        <h3 className="text-lg font-bold text-white">Organization Profile</h3>
                    </div>

                    <div className="glass-panel p-8 rounded-[2rem] space-y-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Legal Entity Name</label>
                            <div className="relative">
                                <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={18} />
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 pl-12 text-sm text-white focus:border-brand-500/50 outline-none transition-all"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Tax ID / GSTIN</label>
                                <div className="relative">
                                    <Hash className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={18} />
                                    <input
                                        type="text"
                                        value={formData.taxId}
                                        onChange={(e) => setFormData({ ...formData, taxId: e.target.value })}
                                        placeholder="Enter Tax ID"
                                        className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 pl-12 text-sm text-white focus:border-brand-500/50 outline-none transition-all"
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Currency</label>
                                <div className="relative">
                                    <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={18} />
                                    <select
                                        value={formData.currency}
                                        onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                                        className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 pl-12 text-sm text-white focus:border-brand-500/50 outline-none transition-all appearance-none"
                                    >
                                        <option value="INR">INR (₹)</option>
                                        <option value="USD">USD ($)</option>
                                        <option value="EUR">EUR (€)</option>
                                        <option value="GBP">GBP (£)</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Registered Billing Address</label>
                            <div className="relative">
                                <MapPin className="absolute left-4 top-4 text-white/20" size={18} />
                                <textarea
                                    value={formData.billingAddress}
                                    onChange={(e) => setFormData({ ...formData, billingAddress: e.target.value })}
                                    rows={3}
                                    className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 pl-12 text-sm text-white focus:border-brand-500/50 outline-none transition-all resize-none"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Preferences Section */}
                <div className="space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="h-8 w-8 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
                            <Zap size={18} />
                        </div>
                        <h3 className="text-lg font-bold text-white">Sourcing Control</h3>
                    </div>

                    <div className="glass-panel p-8 rounded-[2rem] space-y-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">System Timezone</label>
                            <div className="relative">
                                <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={18} />
                                <select
                                    value={formData.timezone}
                                    onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                                    className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 pl-12 text-sm text-white focus:border-brand-500/50 outline-none transition-all appearance-none"
                                >
                                    <option value="Asia/Kolkata">IST (UTC+5:30)</option>
                                    <option value="GMT">GMT (UTC+0)</option>
                                    <option value="EST">EST (UTC-5)</option>
                                    <option value="PST">PST (UTC-8)</option>
                                </select>
                            </div>
                        </div>

                        <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/5 space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="space-y-1">
                                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Autonomous Proposals</h4>
                                    <p className="text-[10px] text-white/40">Enable Level 2 auto-release for critical stock shortfalls.</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setFormData({ ...formData, autoReleaseEnabled: !formData.autoReleaseEnabled })}
                                    className={cn(
                                        "h-6 w-10 rounded-full transition-all relative",
                                        formData.autoReleaseEnabled ? "bg-brand-500" : "bg-white/10"
                                    )}
                                >
                                    <div className={cn(
                                        "absolute top-1 h-4 w-4 rounded-full bg-white transition-all shadow-sm",
                                        formData.autoReleaseEnabled ? "left-5" : "left-1"
                                    )} />
                                </button>
                            </div>
                        </div>

                        <div className="p-6 rounded-2xl bg-brand-500/5 border border-brand-500/10">
                            <div className="flex gap-3">
                                <AlertCircle size={16} className="text-brand-400 shrink-0" />
                                <p className="text-[10px] text-white/60 leading-relaxed italic">
                                    These settings will apply to <span className="text-white font-bold">all 3 entities</span> within your organization.
                                    Hierarchical bill-to/ship-to overrides should be configured in the Individual Entity settings.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="fixed bottom-12 right-12 flex items-center gap-4">
                <AnimatePresence>
                    {showSuccess && (
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-bold shadow-2xl backdrop-blur-md"
                        >
                            <CheckCircle2 size={16} />
                            <span>Preferences Saved Successfully</span>
                        </motion.div>
                    )}
                </AnimatePresence>

                <button
                    type="submit"
                    disabled={isSaving}
                    className="flex items-center gap-2 rounded-2xl bg-brand-500 px-8 py-4 text-sm font-bold text-white shadow-2xl shadow-brand-500/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
                >
                    {isSaving ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white" />
                    ) : (
                        <Save size={18} />
                    )}
                    <span>{isSaving ? "Saving..." : "Update Preferences"}</span>
                </button>
            </div>
        </form>
    );
};

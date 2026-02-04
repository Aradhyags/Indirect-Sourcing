"use client";

import React, { useState, useEffect } from "react";
import { X, Mail, User, Shield, Briefcase, Plus, CheckCircle2, Building2, MapPin, ChevronDown, ChevronUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { query } from "@/lib/db";

interface UserInviteModalProps {
    isOpen: boolean;
    onClose: () => void;
    onInvite: () => void;
    orgId?: string;
}

export const UserInviteModal = ({ isOpen, onClose, onInvite, orgId }: UserInviteModalProps) => {
    const [isInviting, setIsInviting] = useState(false);
    const [entities, setEntities] = useState<any[]>([]);
    const [isSitesOpen, setIsSitesOpen] = useState(false);
    const [formData, setFormData] = useState({
        fullName: "",
        email: "",
        role: "PLANT_USER" as "ORG_ADMIN" | "PLANT_USER",
        allSites: true,
        selectedEntities: [] as string[]
    });

    useEffect(() => {
        if (isOpen && orgId) {
            fetchEntities();
            ensureSchema();
        }
    }, [isOpen, orgId]);

    const ensureSchema = async () => {
        // Silently ensure the join table exists
        await query(`CREATE TABLE IF NOT EXISTS user_site_access (
            user_id UUID REFERENCES users(id) ON DELETE CASCADE,
            entity_id UUID REFERENCES entities(id) ON DELETE CASCADE,
            PRIMARY KEY (user_id, entity_id)
        )`);
    };

    const fetchEntities = async () => {
        const res = await query<any>(`SELECT id, name, type, city_region FROM entities WHERE org_id = '${orgId}'`);
        if (res.success && res.data) {
            setEntities(res.data);
        }
    };

    const toggleEntity = (id: string) => {
        setFormData(prev => ({
            ...prev,
            selectedEntities: prev.selectedEntities.includes(id)
                ? prev.selectedEntities.filter(e => e !== id)
                : [...prev.selectedEntities, id]
        }));
    };

    if (!isOpen) return null;

    const handleInvite = async () => {
        // Validate org_id is present
        if (!orgId) {
            alert("No organization selected. Please select an organization first from the dropdown.");
            return;
        }

        setIsInviting(true);

        const safeName = formData.fullName.replace(/'/g, "''");
        const safeEmail = formData.email.trim().replace(/'/g, "''");

        // 1. Create User
        const userSql = `INSERT INTO users (org_id, full_name, email, role) 
                         VALUES ('${orgId}', '${safeName}', '${safeEmail}', '${formData.role}')
                         RETURNING id`;

        try {
            const userRes = await query<any>(userSql);
            if (userRes.success && userRes.data?.[0]) {
                const userId = userRes.data[0].id;

                // 2. Assign Sites if not "All Sites"
                if (!formData.allSites && formData.selectedEntities.length > 0) {
                    const values = formData.selectedEntities.map(entityId => `('${userId}', '${entityId}')`).join(",");
                    const accessSql = `INSERT INTO user_site_access (user_id, entity_id) VALUES ${values}`;
                    await query(accessSql);
                }

                onInvite();
                onClose();
            } else {
                alert("Invitation failed: " + JSON.stringify(userRes.error || "Unknown error"));
            }
        } catch (error) {
            console.error(error);
            alert("An error occurred while inviting the user.");
        } finally {
            setIsInviting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-panel w-full max-w-lg rounded-[2.5rem] p-8 overflow-hidden relative"
            >
                <div className="absolute top-6 right-8">
                    <button onClick={onClose} className="p-2 rounded-xl bg-white/5 text-white/20 hover:text-white transition-colors">
                        <X size={18} />
                    </button>
                </div>

                <div className="mb-6">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-400 mb-4">
                        <Plus size={24} />
                    </div>
                    <h2 className="text-2xl font-bold text-white tracking-tight">Invite Team Member</h2>
                    <p className="text-sm text-white/40">
                        Assign roles and manage site-level access permissions.
                    </p>
                </div>

                <div className="space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Full Name</label>
                            <div className="relative">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={18} />
                                <input
                                    type="text"
                                    value={formData.fullName}
                                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                                    placeholder="e.g. Michael Chen"
                                    className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 pl-12 text-sm text-white focus:border-brand-500/50 outline-none"
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Email Address</label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={18} />
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    placeholder="michael@company.com"
                                    className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 pl-12 text-sm text-white focus:border-brand-500/50 outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Access Level & Role</label>
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                onClick={() => setFormData({ ...formData, role: "ORG_ADMIN", allSites: true })}
                                className={cn(
                                    "flex items-center gap-3 rounded-2xl border p-4 transition-all text-left",
                                    formData.role === "ORG_ADMIN"
                                        ? "border-brand-500/50 bg-brand-500/5 text-white"
                                        : "border-white/5 bg-white/5 text-white/40 hover:bg-white/10"
                                )}
                            >
                                <Shield size={20} className={formData.role === "ORG_ADMIN" ? "text-brand-400" : ""} />
                                <div className="flex flex-col">
                                    <span className="text-[10px] font-bold uppercase tracking-widest">Org Admin</span>
                                    <span className="text-[9px] opacity-40">System-wide access</span>
                                </div>
                            </button>
                            <button
                                onClick={() => setFormData({ ...formData, role: "PLANT_USER" })}
                                className={cn(
                                    "flex items-center gap-3 rounded-2xl border p-4 transition-all text-left",
                                    formData.role === "PLANT_USER"
                                        ? "border-blue-500/50 bg-blue-500/5 text-white"
                                        : "border-white/5 bg-white/5 text-white/40 hover:bg-white/10"
                                )}
                            >
                                <Briefcase size={20} className={formData.role === "PLANT_USER" ? "text-blue-400" : ""} />
                                <div className="flex flex-col">
                                    <span className="text-[10px] font-bold uppercase tracking-widest">Plant User</span>
                                    <span className="text-[9px] opacity-40">Operational access</span>
                                </div>
                            </button>
                        </div>
                    </div>

                    <div className="space-y-4 rounded-3xl bg-white/[0.02] border border-white/5 p-5">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Building2 size={16} className="text-white/20" />
                                <span className="text-[10px] font-bold uppercase tracking-widest text-white/60">Site Assignment</span>
                            </div>
                            <button
                                onClick={() => setFormData(prev => ({ ...prev, allSites: !prev.allSites }))}
                                className={cn(
                                    "px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest transition-all",
                                    formData.allSites
                                        ? "bg-brand-500 text-white"
                                        : "bg-white/5 text-white/30 hover:bg-white/10"
                                )}
                            >
                                All Sites
                            </button>
                        </div>

                        {!formData.allSites && (
                            <div className="space-y-2 pt-2 border-t border-white/5">
                                <div className="max-h-[120px] overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                                    {entities.map((entity) => (
                                        <button
                                            key={entity.id}
                                            onClick={() => toggleEntity(entity.id)}
                                            className={cn(
                                                "w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all",
                                                formData.selectedEntities.includes(entity.id)
                                                    ? "border-white/20 bg-white/5 text-white"
                                                    : "border-transparent bg-white/[0.02] text-white/30 hover:bg-white/5"
                                            )}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className={cn(
                                                    "h-2 w-2 rounded-full",
                                                    entity.type === 'WAREHOUSE' ? "bg-blue-400" : "bg-brand-400"
                                                )} />
                                                <div className="flex flex-col">
                                                    <span className="text-xs font-bold">{entity.name}</span>
                                                    <span className="text-[9px] opacity-40 uppercase tracking-tighter">{entity.type} &bull; {entity.city_region}</span>
                                                </div>
                                            </div>
                                            {formData.selectedEntities.includes(entity.id) && <CheckCircle2 size={14} className="text-brand-400" />}
                                        </button>
                                    ))}
                                    {entities.length === 0 && (
                                        <div className="py-4 text-center text-[10px] text-white/20 uppercase tracking-widest">No sites found</div>
                                    )}
                                </div>
                            </div>
                        )}

                        {formData.allSites && (
                            <div className="py-4 text-center">
                                <p className="text-[10px] text-white/20 uppercase tracking-widest leading-relaxed">
                                    User will have access to all <span className="text-white/40">{entities.length} current sites</span><br />and any future sites added to this organization.
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="flex gap-4 pt-2">
                        <button onClick={onClose} disabled={isInviting} className="flex-1 rounded-2xl bg-white/5 py-4 text-sm font-bold text-white/40 hover:bg-white/10 hover:text-white transition-all">Cancel</button>
                        <button
                            onClick={handleInvite}
                            disabled={isInviting || !formData.email || !formData.fullName || (!formData.allSites && formData.selectedEntities.length === 0)}
                            className="flex-[2] rounded-2xl bg-brand-500 py-4 text-sm font-bold text-white shadow-xl shadow-brand-500/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
                        >
                            {isInviting ? "Sending..." : "Send Invitation"}
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

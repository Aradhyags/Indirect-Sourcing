"use client";

import React, { useState, useEffect } from "react";
import {
    Building2,
    Plus,
    Search,
    MapPin,
    Users,
    X,
    Check,
    Loader2,
    Edit2,
    Trash2,
    ChevronRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { query } from "@/lib/db";
import Link from "next/link";

interface Organization {
    id: string;
    name: string;
    contact_email: string;
    contact_phone: string;
    created_at: string;
    entity_count?: number;
    user_count?: number;
}

export default function AggregatorCustomersPage() {
    const [organizations, setOrganizations] = useState<Organization[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [showModal, setShowModal] = useState(false);
    const [editingOrg, setEditingOrg] = useState<Organization | null>(null);

    // Form state
    const [formData, setFormData] = useState({
        name: "",
        contact_email: "",
        contact_phone: "",
    });
    const [formError, setFormError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        fetchOrganizations();
    }, []);

    const fetchOrganizations = async () => {
        setIsLoading(true);

        const res = await query<any>(`
            SELECT o.*,
                (SELECT COUNT(*) FROM entities WHERE org_id = o.id) as entity_count,
                (SELECT COUNT(*) FROM users WHERE org_id = o.id) as user_count
            FROM organizations o
            ORDER BY o.name
        `);

        if (res.success && res.data) {
            setOrganizations(res.data);
        }
        setIsLoading(false);
    };

    const openCreateModal = () => {
        setEditingOrg(null);
        setFormData({ name: "", contact_email: "", contact_phone: "" });
        setFormError(null);
        setShowModal(true);
    };

    const openEditModal = (org: Organization) => {
        setEditingOrg(org);
        setFormData({
            name: org.name,
            contact_email: org.contact_email || "",
            contact_phone: org.contact_phone || "",
        });
        setFormError(null);
        setShowModal(true);
    };

    const handleSave = async () => {
        if (!formData.name) {
            setFormError("Organization name is required");
            return;
        }

        setIsSaving(true);
        try {
            if (editingOrg) {
                await query(`
                    UPDATE organizations SET 
                        name = '${formData.name}',
                        contact_email = '${formData.contact_email}',
                        contact_phone = '${formData.contact_phone}'
                    WHERE id = '${editingOrg.id}'
                `);
            } else {
                await query(`
                    INSERT INTO organizations (name, contact_email, contact_phone)
                    VALUES ('${formData.name}', '${formData.contact_email}', '${formData.contact_phone}')
                `);
            }
            setShowModal(false);
            fetchOrganizations();
        } catch (err: any) {
            setFormError(err.message || "Failed to save");
        } finally {
            setIsSaving(false);
        }
    };

    const filteredOrgs = organizations.filter(org =>
        org.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="font-heading text-3xl font-bold tracking-tight text-white uppercase italic">
                        Customers
                    </h1>
                    <p className="text-white/40">Manage customer organizations and their sites</p>
                </div>
                <button
                    onClick={openCreateModal}
                    className="flex items-center gap-2 rounded-xl bg-blue-500/10 border border-blue-500/30 px-4 py-2 text-sm font-bold text-blue-400 hover:bg-blue-500/20 transition-colors"
                >
                    <Plus size={16} />
                    Add Customer
                </button>
            </div>

            {/* Search */}
            <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                <input
                    type="text"
                    placeholder="Search customers..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full max-w-md rounded-xl bg-white/5 border border-white/10 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-blue-500/50"
                />
            </div>

            {/* Customer Cards */}
            {isLoading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="animate-spin text-white/30" size={24} />
                </div>
            ) : filteredOrgs.length === 0 ? (
                <div className="text-center py-12 text-white/40">
                    <Building2 size={40} className="mx-auto mb-3 opacity-30" />
                    <p>No customers found</p>
                </div>
            ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredOrgs.map((org) => (
                        <div key={org.id} className="glass-panel rounded-2xl p-5 hover:border-blue-500/30 transition-colors group">
                            <div className="flex items-start justify-between mb-3">
                                <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                                    <Building2 size={20} className="text-blue-400" />
                                </div>
                                <div className="flex gap-1">
                                    <button
                                        onClick={() => openEditModal(org)}
                                        className="p-2 rounded-lg hover:bg-white/10 text-white/40 hover:text-white opacity-0 group-hover:opacity-100 transition-all"
                                    >
                                        <Edit2 size={14} />
                                    </button>
                                </div>
                            </div>

                            <h3 className="text-lg font-bold text-white mb-1">{org.name}</h3>
                            {org.contact_email && (
                                <p className="text-xs text-white/40 mb-3">{org.contact_email}</p>
                            )}

                            <div className="flex items-center gap-4 text-xs text-white/50">
                                <span className="flex items-center gap-1">
                                    <MapPin size={12} />
                                    {org.entity_count || 0} Sites
                                </span>
                                <span className="flex items-center gap-1">
                                    <Users size={12} />
                                    {org.user_count || 0} Users
                                </span>
                            </div>

                            <Link
                                href={`/?orgId=${org.id}`}
                                className="mt-4 flex items-center justify-center gap-2 w-full py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-white/60 hover:bg-white/10 hover:text-white transition-colors"
                            >
                                View Portal
                                <ChevronRight size={12} />
                            </Link>
                        </div>
                    ))}
                </div>
            )}

            {/* Create/Edit Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="glass-panel w-full max-w-md rounded-3xl p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-bold text-white">
                                {editingOrg ? "Edit Customer" : "Add Customer"}
                            </h3>
                            <button onClick={() => setShowModal(false)} className="text-white/40 hover:text-white">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Organization Name</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="e.g. Tata Steel"
                                    className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-blue-500/50"
                                />
                            </div>

                            <div>
                                <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Contact Email</label>
                                <input
                                    type="email"
                                    value={formData.contact_email}
                                    onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                                    placeholder="admin@company.com"
                                    className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-blue-500/50"
                                />
                            </div>

                            <div>
                                <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Contact Phone</label>
                                <input
                                    type="tel"
                                    value={formData.contact_phone}
                                    onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                                    placeholder="+91 98xxxxx"
                                    className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-blue-500/50"
                                />
                            </div>

                            {formError && (
                                <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2">
                                    {formError}
                                </div>
                            )}

                            <div className="flex gap-3 pt-2">
                                <button
                                    onClick={() => setShowModal(false)}
                                    className="flex-1 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white/60 font-medium hover:bg-white/10"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSave}
                                    disabled={isSaving}
                                    className="flex-1 py-2.5 rounded-xl bg-blue-500 text-white font-bold hover:bg-blue-600 disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                                    {editingOrg ? "Update" : "Create"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

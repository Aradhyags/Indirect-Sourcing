"use client";

import React, { useState, useEffect } from "react";
import {
    Users,
    Plus,
    Search,
    Building2,
    Store,
    Shield,
    Mail,
    X,
    Check,
    Loader2,
    Trash2,
    Edit2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { query } from "@/lib/db";

interface User {
    id: string;
    email: string;
    name: string;
    entity_type: "AGGREGATOR" | "CUSTOMER" | "VENDOR";
    org_id?: string;
    supplier_id?: string;
    org_name?: string;
    supplier_name?: string;
    last_login?: string;
    created_at: string;
}

interface Organization {
    id: string;
    name: string;
}

interface Supplier {
    id: string;
    name: string;
}

export function UserManagement() {
    const [users, setUsers] = useState<User[]>([]);
    const [organizations, setOrganizations] = useState<Organization[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [filterType, setFilterType] = useState<string>("ALL");
    const [showModal, setShowModal] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);

    // Form state
    const [formData, setFormData] = useState({
        email: "",
        name: "",
        password: "",
        entity_type: "CUSTOMER" as "AGGREGATOR" | "CUSTOMER" | "VENDOR",
        org_id: "",
        supplier_id: "",
    });
    const [formError, setFormError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setIsLoading(true);

        // Fetch users with org/supplier names
        const usersRes = await query<User>(`
            SELECT u.*, o.name as org_name, s.name as supplier_name
            FROM users u
            LEFT JOIN organizations o ON u.org_id = o.id
            LEFT JOIN suppliers s ON u.supplier_id = s.id
            ORDER BY u.created_at DESC
        `);
        if (usersRes.success && usersRes.data) {
            setUsers(usersRes.data);
        }

        // Fetch organizations
        const orgsRes = await query<Organization>(`SELECT id, name FROM organizations ORDER BY name`);
        if (orgsRes.success && orgsRes.data) {
            setOrganizations(orgsRes.data);
        }

        // Fetch suppliers
        const suppRes = await query<Supplier>(`SELECT id, name FROM suppliers ORDER BY name`);
        if (suppRes.success && suppRes.data) {
            setSuppliers(suppRes.data);
        }

        setIsLoading(false);
    };

    const openCreateModal = () => {
        setEditingUser(null);
        setFormData({
            email: "",
            name: "",
            password: "",
            entity_type: "CUSTOMER",
            org_id: "",
            supplier_id: "",
        });
        setFormError(null);
        setShowModal(true);
    };

    const openEditModal = (user: User) => {
        setEditingUser(user);
        setFormData({
            email: user.email || "",
            name: user.name || "",
            password: "",
            entity_type: user.entity_type,
            org_id: user.org_id || "",
            supplier_id: user.supplier_id || "",
        });
        setFormError(null);
        setShowModal(true);
    };

    const handleSave = async () => {
        setFormError(null);

        // Validation
        if (!formData.email || !formData.name) {
            setFormError("Email and name are required");
            return;
        }
        if (!editingUser && !formData.password) {
            setFormError("Password is required for new users");
            return;
        }
        if (formData.entity_type === "CUSTOMER" && !formData.org_id) {
            setFormError("Please select an organization for customer users");
            return;
        }
        if (formData.entity_type === "VENDOR" && !formData.supplier_id) {
            setFormError("Please select a supplier for vendor users");
            return;
        }

        setIsSaving(true);

        try {
            if (editingUser) {
                // Update existing user
                let updateSql = `
                    UPDATE users SET 
                        email = '${formData.email}',
                        name = '${formData.name}',
                        entity_type = '${formData.entity_type}',
                        org_id = ${formData.entity_type === "CUSTOMER" ? `'${formData.org_id}'` : "NULL"},
                        supplier_id = ${formData.entity_type === "VENDOR" ? `'${formData.supplier_id}'` : "NULL"}
                `;
                if (formData.password) {
                    updateSql += `, password_hash = '${formData.password}'`;
                }
                updateSql += ` WHERE id = '${editingUser.id}'`;

                await query(updateSql);
            } else {
                // Create new user
                await query(`
                    INSERT INTO users (email, name, password_hash, entity_type, org_id, supplier_id)
                    VALUES (
                        '${formData.email}',
                        '${formData.name}',
                        '${formData.password}',
                        '${formData.entity_type}',
                        ${formData.entity_type === "CUSTOMER" ? `'${formData.org_id}'` : "NULL"},
                        ${formData.entity_type === "VENDOR" ? `'${formData.supplier_id}'` : "NULL"}
                    )
                `);
            }

            setShowModal(false);
            fetchData();
        } catch (err: any) {
            setFormError(err.message || "Failed to save user");
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (userId: string) => {
        if (!confirm("Are you sure you want to delete this user?")) return;

        await query(`DELETE FROM users WHERE id = '${userId}'`);
        fetchData();
    };

    const filteredUsers = users.filter(user => {
        const matchesSearch =
            user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesFilter = filterType === "ALL" || user.entity_type === filterType;
        return matchesSearch && matchesFilter;
    });

    const getEntityBadge = (type: string) => {
        switch (type) {
            case "AGGREGATOR":
                return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">Platform Admin</span>;
            case "CUSTOMER":
                return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">Customer</span>;
            case "VENDOR":
                return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-500/20 text-orange-400 border border-orange-500/30">Vendor</span>;
            default:
                return null;
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold text-white">User Management</h2>
                    <p className="text-sm text-white/40">Manage all platform users</p>
                </div>
                <button
                    onClick={openCreateModal}
                    className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-2 text-sm font-bold text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                >
                    <Plus size={16} />
                    Add User
                </button>
            </div>

            {/* Filters */}
            <div className="flex gap-3">
                <div className="relative flex-1">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                    <input
                        type="text"
                        placeholder="Search users..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full rounded-xl bg-white/5 border border-white/10 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-emerald-500/50"
                    />
                </div>
                <div className="flex gap-2">
                    {["ALL", "AGGREGATOR", "CUSTOMER", "VENDOR"].map((type) => (
                        <button
                            key={type}
                            onClick={() => setFilterType(type)}
                            className={cn(
                                "px-3 py-2 rounded-xl text-xs font-bold transition-colors",
                                filterType === type
                                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                    : "bg-white/5 text-white/50 border border-white/10 hover:bg-white/10"
                            )}
                        >
                            {type === "ALL" ? "All" : type === "AGGREGATOR" ? "Admins" : type === "CUSTOMER" ? "Customers" : "Vendors"}
                        </button>
                    ))}
                </div>
            </div>

            {/* Users Table */}
            <div className="glass-panel overflow-hidden rounded-2xl">
                {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="animate-spin text-white/30" size={24} />
                    </div>
                ) : filteredUsers.length === 0 ? (
                    <div className="text-center py-12 text-white/40">
                        <Users size={40} className="mx-auto mb-3 opacity-30" />
                        <p>No users found</p>
                    </div>
                ) : (
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-white/5 bg-white/5 text-[10px] uppercase tracking-widest text-white/30">
                                <th className="px-6 py-3 font-bold">User</th>
                                <th className="px-6 py-3 font-bold">Type</th>
                                <th className="px-6 py-3 font-bold">Organization</th>
                                <th className="px-6 py-3 font-bold">Last Login</th>
                                <th className="px-6 py-3 font-bold text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {filteredUsers.map((user) => (
                                <tr key={user.id} className="hover:bg-white/[0.02]">
                                    <td className="px-6 py-4">
                                        <p className="font-medium text-white">{user.name}</p>
                                        <p className="text-xs text-white/40">{user.email}</p>
                                    </td>
                                    <td className="px-6 py-4">
                                        {getEntityBadge(user.entity_type)}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-white/60">
                                        {user.org_name || user.supplier_name || "—"}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-white/40">
                                        {user.last_login ? new Date(user.last_login).toLocaleDateString() : "Never"}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <button
                                                onClick={() => openEditModal(user)}
                                                className="p-2 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-colors"
                                            >
                                                <Edit2 size={14} />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(user.id)}
                                                className="p-2 rounded-lg hover:bg-red-500/10 text-white/40 hover:text-red-400 transition-colors"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Create/Edit Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="glass-panel w-full max-w-md rounded-3xl p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-bold text-white">
                                {editingUser ? "Edit User" : "Add User"}
                            </h3>
                            <button onClick={() => setShowModal(false)} className="text-white/40 hover:text-white">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="space-y-4">
                            {/* Entity Type */}
                            <div>
                                <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">User Type</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {(["AGGREGATOR", "CUSTOMER", "VENDOR"] as const).map((type) => (
                                        <button
                                            key={type}
                                            onClick={() => setFormData({ ...formData, entity_type: type, org_id: "", supplier_id: "" })}
                                            className={cn(
                                                "py-2 rounded-xl text-xs font-bold border transition-colors flex items-center justify-center gap-1",
                                                formData.entity_type === type
                                                    ? type === "AGGREGATOR" ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                                                        : type === "CUSTOMER" ? "bg-blue-500/20 text-blue-400 border-blue-500/30"
                                                            : "bg-orange-500/20 text-orange-400 border-orange-500/30"
                                                    : "bg-white/5 text-white/50 border-white/10 hover:bg-white/10"
                                            )}
                                        >
                                            {type === "AGGREGATOR" && <Shield size={12} />}
                                            {type === "CUSTOMER" && <Building2 size={12} />}
                                            {type === "VENDOR" && <Store size={12} />}
                                            {type === "AGGREGATOR" ? "Admin" : type === "CUSTOMER" ? "Customer" : "Vendor"}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Organization (for CUSTOMER) */}
                            {formData.entity_type === "CUSTOMER" && (
                                <div>
                                    <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Organization</label>
                                    <select
                                        value={formData.org_id}
                                        onChange={(e) => setFormData({ ...formData, org_id: e.target.value })}
                                        className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/50 [&>option]:bg-slate-900 [&>option]:text-white"
                                    >
                                        <option value="" className="bg-slate-900 text-white/50">Select organization...</option>
                                        {organizations.map((org) => (
                                            <option key={org.id} value={org.id} className="bg-slate-900 text-white">{org.name}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {/* Supplier (for VENDOR) */}
                            {formData.entity_type === "VENDOR" && (
                                <div>
                                    <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Supplier</label>
                                    <select
                                        value={formData.supplier_id}
                                        onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
                                        className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white outline-none focus:border-orange-500/50 [&>option]:bg-slate-900 [&>option]:text-white"
                                    >
                                        <option value="" className="bg-slate-900 text-white/50">Select supplier...</option>
                                        {suppliers.map((s) => (
                                            <option key={s.id} value={s.id} className="bg-slate-900 text-white">{s.name}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {/* Name */}
                            <div>
                                <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Name</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="John Doe"
                                    className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-emerald-500/50"
                                />
                            </div>

                            {/* Email */}
                            <div>
                                <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Email</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    placeholder="john@company.com"
                                    className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-emerald-500/50"
                                />
                            </div>

                            {/* Password */}
                            <div>
                                <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">
                                    Password {editingUser && <span className="text-white/20">(leave blank to keep current)</span>}
                                </label>
                                <input
                                    type="password"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    placeholder="••••••••"
                                    className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-emerald-500/50"
                                />
                            </div>

                            {/* Error */}
                            {formError && (
                                <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2">
                                    {formError}
                                </div>
                            )}

                            {/* Actions */}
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
                                    className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-white font-bold hover:bg-emerald-600 disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                                    {editingUser ? "Update" : "Create"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

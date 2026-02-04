"use client";

import React, { useState } from "react";
import {
    ShieldCheck,
    Plus,
    Building2,
    Search,
    Globe,
    Users,
    ExternalLink,
    CheckCircle2,
    Clock,
    AlertTriangle,
    TrendingUp,
    AlertCircle,
    Activity,
    Mail,
    Trash2,
    Edit3,
    UserPlus,
    Shield,
    Briefcase
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";

import { query } from "@/lib/db";

interface PlatformUser {
    id: string;
    email: string;
    full_name: string;
    role: string;
    org_id?: string;
    org_name?: string;
}

interface Organization {
    id: string;
    name: string;
    tax_id: string;
    billing_address?: string;
    created_at?: string;
    // UI specific mock fields for now
    plantsCount?: number;
    usersCount?: number;
    billingTier?: string;
}

export default function SuperAdminPage() {
    const [isAddingOrg, setIsAddingOrg] = useState(false);
    const [isMounted, setIsMounted] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [organizations, setOrganizations] = useState<Organization[]>([]);
    const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
    const [formData, setFormData] = useState({
        name: "",
        tax_id: "",
        billing_tier: "ENTERPRISE",
        address: ""
    });

    const [stats, setStats] = useState({
        tenants: "0",
        users: "0",
        spend: "₹0"
    });

    const [shortfalls, setShortfalls] = useState<any[]>([]);

    // User Management State
    const [users, setUsers] = useState<PlatformUser[]>([]);
    const [isAddingUser, setIsAddingUser] = useState(false);
    const [editingUser, setEditingUser] = useState<PlatformUser | null>(null);
    const [userFormData, setUserFormData] = useState({
        full_name: "",
        email: "",
        role: "PLANT_USER" as "SUPER_ADMIN" | "ORG_ADMIN" | "PLANT_USER",
        org_id: ""
    });

    const fetchStats = async () => {
        const orgsRes = await query<any>("SELECT COUNT(*) as count FROM organizations");
        const usersRes = await query<any>("SELECT COUNT(*) as count FROM users");
        const spendRes = await query<any>("SELECT SUM(total_value) as spend FROM purchase_orders");

        setStats({
            tenants: orgsRes.data?.[0]?.count?.toString() || "0",
            users: usersRes.data?.[0]?.count?.toString() || "0",
            spend: `₹${(spendRes.data?.[0]?.spend || 0).toLocaleString()}`
        });
    };

    const fetchShortfalls = async () => {
        const sql = `
            SELECT o.name as org_name, p.description as item, i.current_stock, i.rop_level_2 
            FROM inventory i 
            JOIN entities e ON i.warehouse_id = e.id 
            JOIN organizations o ON e.org_id = o.id 
            JOIN products p ON i.product_id = p.id 
            WHERE i.current_stock <= i.rop_level_2 
            LIMIT 5
        `;
        const res = await query<any>(sql);
        if (res.success) {
            setShortfalls(res.data || []);
        }
    };

    const fetchOrgs = async () => {
        setIsLoading(true);
        const res = await query<Organization>("SELECT * FROM organizations ORDER BY created_at DESC");
        if (res.success && res.data) {
            setOrganizations(res.data);
        }
        setIsLoading(false);
    };

    const fetchUsers = async () => {
        const res = await query<PlatformUser>(`
            SELECT u.id, u.email, u.full_name, u.role, u.org_id, o.name as org_name
            FROM users u
            LEFT JOIN organizations o ON u.org_id = o.id
            ORDER BY u.role, u.full_name
        `);
        if (res.success && res.data) {
            setUsers(res.data);
        }
    };

    const handleUserSave = async () => {
        if (!userFormData.email || !userFormData.full_name) return;

        const safeName = userFormData.full_name.replace(/'/g, "''");
        const safeEmail = userFormData.email.trim().toLowerCase().replace(/'/g, "''");
        const orgIdValue = userFormData.org_id ? `'${userFormData.org_id}'` : "NULL";

        const sql = editingUser
            ? `UPDATE users SET full_name = '${safeName}', email = '${safeEmail}', role = '${userFormData.role}', org_id = ${orgIdValue} WHERE id = '${editingUser.id}'`
            : `INSERT INTO users (full_name, email, role, org_id, password_hash) VALUES ('${safeName}', '${safeEmail}', '${userFormData.role}', ${orgIdValue}, 'password')`;

        const res = await query(sql);
        if (res.success) {
            setIsAddingUser(false);
            setEditingUser(null);
            setUserFormData({ full_name: "", email: "", role: "PLANT_USER", org_id: "" });
            fetchUsers();
            fetchStats();
        } else {
            alert(`Error ${editingUser ? 'updating' : 'creating'} user: ` + res.error);
        }
    };

    const startEditUser = (user: PlatformUser) => {
        setEditingUser(user);
        setUserFormData({
            full_name: user.full_name,
            email: user.email,
            role: user.role as any,
            org_id: user.org_id || ""
        });
        setIsAddingUser(true);
    };

    const handleDeleteUser = async (userId: string, userName: string) => {
        if (!confirm(`Delete user "${userName}"? They will no longer be able to login.`)) return;
        const res = await query(`DELETE FROM users WHERE id = '${userId}'`);
        if (res.success) {
            fetchUsers();
            fetchStats();
        } else {
            alert("Delete failed: " + res.error);
        }
    };

    React.useEffect(() => {
        // Mark user as super admin in session for cross-page persistence
        if (typeof window !== 'undefined') {
            sessionStorage.setItem('isSuperAdmin', 'true');
        }

        setIsMounted(true);
        fetchOrgs();
        fetchStats();
        fetchShortfalls();
        fetchUsers();
    }, []);

    const handleProvision = async () => {
        if (!formData.name) return;

        const safeName = formData.name.replace(/'/g, "''");
        const safeTaxId = formData.tax_id.replace(/'/g, "''");
        const safeAddress = formData.address.replace(/'/g, "''");

        const sql = editingOrg
            ? `UPDATE organizations SET name = '${safeName}', tax_id = '${safeTaxId}', billing_address = '${safeAddress}' WHERE id = '${editingOrg.id}'`
            : `INSERT INTO organizations (name, tax_id, billing_address) VALUES ('${safeName}', '${safeTaxId}', '${safeAddress}')`;

        const res = await query(sql);

        if (res.success) {
            setIsAddingOrg(false);
            setEditingOrg(null);
            setFormData({ name: "", tax_id: "", billing_tier: "ENTERPRISE", address: "" });
            fetchOrgs();
        } else {
            alert(`Error ${editingOrg ? 'updating' : 'provisioning'} tenant: ` + res.error);
        }
    };

    const startEdit = (org: Organization) => {
        setEditingOrg(org);
        setFormData({
            name: org.name,
            tax_id: org.tax_id || "",
            billing_tier: "ENTERPRISE",
            address: org.billing_address || ""
        });
        setIsAddingOrg(true);
    };

    const handleDelete = async (orgId: string, orgName: string) => {
        if (!confirm(`Are you sure you want to delete ${orgName}? All associated data (entities, users, inventory) will be lost.`)) return;
        const res = await query(`DELETE FROM organizations WHERE id = '${orgId}'`);
        if (res.success) fetchOrgs();
        else alert("Delete failed: " + res.error);
    };

    if (!isMounted) return null;

    return (
        <div className="space-y-10 pb-20">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-3xl bg-brand-500/10 text-brand-400">
                        <ShieldCheck size={24} />
                    </div>
                    <div>
                        <h1 className="font-heading text-3xl font-bold tracking-tight text-white">Platform Control</h1>
                        <p className="text-sm text-white/40">Multi-Tenant Organization Management & Provisioning</p>
                    </div>
                </div>
                <button
                    onClick={() => {
                        setEditingOrg(null);
                        setFormData({ name: "", tax_id: "", billing_tier: "ENTERPRISE", address: "" });
                        setIsAddingOrg(true);
                    }}
                    className="flex items-center gap-2 rounded-2xl bg-brand-500 px-6 py-3 text-sm font-bold text-white shadow-xl shadow-brand-500/20 transition-all hover:scale-[1.02] active:scale-95"
                >
                    <Plus size={18} />
                    <span>Provision Organization</span>
                </button>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
                {[
                    { label: "Total Tenants", value: stats.tenants, icon: Globe, color: "text-blue-400" },
                    { label: "Platform Spend", value: stats.spend, icon: TrendingUp, color: "text-brand-400" },
                    { label: "Platform Users", value: stats.users, icon: Users, color: "text-amber-400" },
                    { label: "System Health", value: "99.9%", icon: Activity, color: "text-green-400" },
                ].map((stat, i) => (
                    <motion.div
                        key={stat.label}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="glass-panel p-6"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase tracking-widest text-white/20">{stat.label}</span>
                            <stat.icon size={18} className={stat.color} />
                        </div>
                        <div className="mt-2 text-3xl font-bold text-white tracking-tight">{stat.value}</div>
                    </motion.div>
                ))}
            </div>

            <div className="mt-12 space-y-8">
                <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold text-white tracking-tight">Access Hub <span className="text-white/20 font-light ml-2">Platform Directories</span></h2>
                </div>

                <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
                    <div className="glass-panel overflow-hidden rounded-[2.5rem]">
                        <div className="flex items-center justify-between border-b border-white/5 bg-white/5 p-8">
                            <div className="flex items-center gap-3">
                                <Building2 size={20} className="text-brand-400" />
                                <h3 className="font-bold text-white uppercase tracking-wider text-sm">Active Tenants</h3>
                            </div>
                        </div>
                        <div className="divide-y divide-white/5 max-h-[500px] overflow-y-auto">
                            {organizations.map((org) => (
                                <div key={org.id} className="group flex items-center justify-between p-6 transition-colors hover:bg-white/[0.02]">
                                    <div className="flex items-center gap-4">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/5 text-white/40">
                                            <Building2 size={20} />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-white text-sm uppercase">{org.name}</h4>
                                            <p className="text-[10px] text-white/30 uppercase tracking-widest">{org.billingTier || "ENTERPRISE"}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => startEdit(org)}
                                            className="rounded-xl bg-white/5 p-2 text-white/40 hover:bg-brand-500/10 hover:text-brand-400 transition-all"
                                        >
                                            <Activity size={14} />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(org.id, org.name)}
                                            className="rounded-xl bg-white/5 p-2 text-white/40 hover:bg-red-500/10 hover:text-red-400 transition-all"
                                        >
                                            <AlertTriangle size={14} />
                                        </button>
                                        <Link
                                            href={`/admin?orgId=${org.id}&role=SUPER_ADMIN`}
                                            className="rounded-xl bg-white/5 px-4 py-2 text-[10px] font-bold text-white/60 transition-all hover:bg-brand-500 hover:text-white uppercase tracking-widest"
                                        >
                                            Manage
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="glass-panel overflow-hidden rounded-[2.5rem]">
                        <div className="flex items-center justify-between border-b border-white/5 bg-white/5 p-8">
                            <div className="flex items-center gap-3">
                                <Users size={20} className="text-amber-400" />
                                <h3 className="font-bold text-white uppercase tracking-wider text-sm">Platform Users</h3>
                            </div>
                            <button
                                onClick={() => {
                                    setEditingUser(null);
                                    setUserFormData({ full_name: "", email: "", role: "PLANT_USER", org_id: "" });
                                    setIsAddingUser(true);
                                }}
                                className="flex items-center gap-2 rounded-xl bg-amber-500/10 px-4 py-2 text-[10px] font-bold text-amber-400 transition-all hover:bg-amber-500/20 uppercase tracking-widest"
                            >
                                <UserPlus size={14} />
                                Add User
                            </button>
                        </div>
                        <div className="divide-y divide-white/5 max-h-[500px] overflow-y-auto">
                            {users.length === 0 ? (
                                <div className="p-8 text-center text-white/20 text-sm">No users found. Click "Add User" to create one.</div>
                            ) : (
                                users.map((user) => (
                                    <div key={user.id} className="group flex items-center justify-between p-6 hover:bg-white/[0.02]">
                                        <div className="flex items-center gap-4">
                                            <div className={cn(
                                                "flex h-10 w-10 items-center justify-center rounded-2xl",
                                                user.role === 'SUPER_ADMIN' ? "bg-brand-500/10 text-brand-400" :
                                                    user.role === 'ORG_ADMIN' ? "bg-blue-500/10 text-blue-400" :
                                                        "bg-white/5 text-white/40"
                                            )}>
                                                {user.role === 'SUPER_ADMIN' ? <Shield size={20} /> :
                                                    user.role === 'ORG_ADMIN' ? <Building2 size={20} /> :
                                                        <Briefcase size={20} />}
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-white text-sm">{user.full_name}</h4>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    <span className="text-[9px] text-white/20 uppercase font-black">{user.org_name || 'PLATFORM'}</span>
                                                    <span className="h-1 w-1 rounded-full bg-white/10" />
                                                    <span className={cn(
                                                        "text-[9px] font-bold tracking-tighter uppercase",
                                                        user.role === 'SUPER_ADMIN' ? "text-brand-400" :
                                                            user.role === 'ORG_ADMIN' ? "text-blue-400" :
                                                                "text-amber-400"
                                                    )}>{(user.role || 'USER').replace('_', ' ')}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="text-[10px] text-white/20 font-mono">{user.email}</div>
                                            <button
                                                onClick={() => startEditUser(user)}
                                                className="opacity-0 group-hover:opacity-100 rounded-lg bg-white/5 p-2 text-white/40 hover:bg-blue-500/10 hover:text-blue-400 transition-all"
                                            >
                                                <Edit3 size={14} />
                                            </button>
                                            <button
                                                onClick={() => handleDeleteUser(user.id, user.full_name)}
                                                className="opacity-0 group-hover:opacity-100 rounded-lg bg-white/5 p-2 text-white/40 hover:bg-red-500/10 hover:text-red-400 transition-all"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <AnimatePresence>
                {isAddingOrg && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="glass-panel w-full max-w-xl rounded-[2.5rem] p-10"
                        >
                            <h2 className="text-2xl font-bold text-white mb-2">{editingOrg ? 'Edit' : 'Provision'} Organization</h2>
                            <p className="text-sm text-white/40 mb-8">{editingOrg ? 'Update enterprise settings for this tenant.' : 'Onboard a new enterprise tenant into the ecosystem.'}</p>

                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Organization Name</label>
                                    <input
                                        type="text"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        placeholder="e.g. Zenith Industrial Group"
                                        className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white focus:border-brand-500/50 outline-none"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Tax/GST ID</label>
                                        <input
                                            type="text"
                                            value={formData.tax_id}
                                            onChange={(e) => setFormData({ ...formData, tax_id: e.target.value })}
                                            placeholder="GTSIN-12345678"
                                            className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white focus:border-brand-500/50 outline-none"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Billing Tier</label>
                                        <select
                                            value={formData.billing_tier}
                                            onChange={(e) => setFormData({ ...formData, billing_tier: e.target.value })}
                                            className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white focus:border-brand-500/50 outline-none appearance-none"
                                        >
                                            <option>ENTERPRISE</option>
                                            <option>PRO</option>
                                            <option>BASIC</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Primary Billing Address</label>
                                    <textarea
                                        rows={2}
                                        value={formData.address}
                                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                        className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white focus:border-brand-500/50 outline-none resize-none"
                                    />
                                </div>

                                <div className="flex gap-4 pt-4">
                                    <button onClick={() => setIsAddingOrg(false)} className="flex-1 rounded-2xl bg-white/5 py-4 text-sm font-bold text-white/40 hover:bg-white/10 transition-colors">Cancel</button>
                                    <button
                                        onClick={handleProvision}
                                        className="flex-[2] rounded-2xl bg-brand-500 py-4 text-sm font-bold text-white shadow-xl shadow-brand-500/20 active:scale-95 transition-all"
                                    >
                                        {editingOrg ? 'Save Changes' : 'Provision Tenant'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}

                {/* User Modal */}
                {isAddingUser && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="glass-panel w-full max-w-lg rounded-[2.5rem] p-10"
                        >
                            <h2 className="text-2xl font-bold text-white mb-2">{editingUser ? 'Edit' : 'Create'} User</h2>
                            <p className="text-sm text-white/40 mb-8">
                                {editingUser ? 'Update user details and permissions.' : 'Add a new user to the platform. Password will be set to "password".'}
                            </p>

                            <div className="space-y-5">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Full Name</label>
                                        <input
                                            type="text"
                                            value={userFormData.full_name}
                                            onChange={(e) => setUserFormData({ ...userFormData, full_name: e.target.value })}
                                            placeholder="e.g. John Doe"
                                            className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white focus:border-brand-500/50 outline-none"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Email Address</label>
                                        <div className="relative">
                                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={16} />
                                            <input
                                                type="email"
                                                value={userFormData.email}
                                                onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })}
                                                placeholder="user@company.com"
                                                className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 pl-11 text-sm text-white focus:border-brand-500/50 outline-none"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Role</label>
                                    <div className="grid grid-cols-3 gap-3">
                                        {[
                                            { key: 'SUPER_ADMIN', label: 'Super Admin', icon: Shield, color: 'brand' },
                                            { key: 'ORG_ADMIN', label: 'Org Admin', icon: Building2, color: 'blue' },
                                            { key: 'PLANT_USER', label: 'Plant User', icon: Briefcase, color: 'amber' },
                                        ].map((role) => (
                                            <button
                                                key={role.key}
                                                onClick={() => setUserFormData({ ...userFormData, role: role.key as any })}
                                                className={cn(
                                                    "flex flex-col items-center gap-2 rounded-2xl border p-4 transition-all",
                                                    userFormData.role === role.key
                                                        ? `border-${role.color}-500/50 bg-${role.color}-500/10`
                                                        : "border-white/5 bg-white/5 hover:bg-white/10"
                                                )}
                                            >
                                                <role.icon size={20} className={userFormData.role === role.key ? `text-${role.color}-400` : "text-white/40"} />
                                                <span className={cn(
                                                    "text-[9px] font-bold uppercase tracking-widest",
                                                    userFormData.role === role.key ? "text-white" : "text-white/40"
                                                )}>{role.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {userFormData.role !== 'SUPER_ADMIN' && (
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Organization</label>
                                        <select
                                            value={userFormData.org_id}
                                            onChange={(e) => setUserFormData({ ...userFormData, org_id: e.target.value })}
                                            className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white focus:border-brand-500/50 outline-none appearance-none"
                                        >
                                            <option value="">Select Organization...</option>
                                            {organizations.map((org) => (
                                                <option key={org.id} value={org.id}>{org.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 p-4">
                                    <p className="text-[11px] text-amber-400 font-medium">
                                        {editingUser ? 'Password remains unchanged.' : 'Default password: "password" — User should change on first login.'}
                                    </p>
                                </div>

                                <div className="flex gap-4 pt-2">
                                    <button
                                        onClick={() => { setIsAddingUser(false); setEditingUser(null); }}
                                        className="flex-1 rounded-2xl bg-white/5 py-4 text-sm font-bold text-white/40 hover:bg-white/10 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleUserSave}
                                        disabled={!userFormData.email || !userFormData.full_name}
                                        className="flex-[2] rounded-2xl bg-amber-500 py-4 text-sm font-bold text-white shadow-xl shadow-amber-500/20 active:scale-95 transition-all disabled:opacity-50"
                                    >
                                        {editingUser ? 'Save Changes' : 'Create User'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}

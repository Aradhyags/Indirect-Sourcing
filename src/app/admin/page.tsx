"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
    Building2,
    Users,
    Settings2,
    Database,
    Plus,
    MoreVertical,
    Shield,
    MapPin,
    Globe,
    Lock,
    Layers,
    CheckCircle2,
    ShoppingBag,
    Link2,
    Cpu,
    TrendingUp,
    AlertCircle,
    Activity,
    Search,
    ChevronRight,
    FileText
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { EntityCard, EntityModal, Entity } from "@/components/admin/EntityManagement";
import { UserInviteModal } from "@/components/admin/UserInviteModal";
import { OrganizationSettings } from "@/components/admin/OrganizationSettings";
import { OrganizationModal } from "@/components/admin/OrganizationModal";
import { CatalogManager } from "@/components/admin/CatalogManager";
import { SupplierManagement } from "@/components/admin/SupplierManagement";
import { ContractManager } from "@/components/admin/ContractManager";
import { query } from "@/lib/db";

export default function AdminPage() {
    return (
        <Suspense fallback={<div className="flex h-screen items-center justify-center text-white/40">Loading Console...</div>}>
            <AdminContent />
        </Suspense>
    );
}

function AdminContent() {
    const searchParams = useSearchParams();
    const urlOrgId = searchParams.get("orgId");
    const userRole = searchParams.get("role") || "ORG_ADMIN"; // Mock role from URL
    const isSuperAdmin = userRole === "SUPER_ADMIN";

    const [activeTab, setActiveTab] = useState(isSuperAdmin ? "organizations" : "entities");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedEntity, setSelectedEntity] = useState<Entity | null>(null);
    const [defaultType, setDefaultType] = useState<'PLANT' | 'WAREHOUSE' | 'OFFICE' | undefined>(undefined);
    const [isMounted, setIsMounted] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [entities, setEntities] = useState<Entity[]>([]);
    const [orgName, setOrgName] = useState("Aradhya Global Services");
    const [currentOrgId, setCurrentOrgId] = useState<string | null>(urlOrgId);
    const [organizations, setOrganizations] = useState<any[]>([]);
    const [metrics, setMetrics] = useState({
        totalSpend: "₹0",
        stockHealth: "0%",
        pendingOrders: "0"
    });
    const [users, setUsers] = useState<any[]>([]);
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [isOrgModalOpen, setIsOrgModalOpen] = useState(false);

    // Fetch organizations and set default
    useEffect(() => {
        const fetchOrgs = async () => {
            const res = await query<any>("SELECT id, name FROM organizations ORDER BY created_at ASC");
            if (res.success && res.data && res.data.length > 0) {
                setOrganizations(res.data);
                if (!urlOrgId) {
                    setCurrentOrgId(res.data[0].id);
                    setOrgName(res.data[0].name);
                }
            }
        };
        fetchOrgs();
    }, [urlOrgId]);

    // Use currentOrgId instead of orgId everywhere
    const orgId = currentOrgId;

    const fetchMetrics = async () => {
        if (!orgId) return;

        // 1. Total Spend
        const spendRes = await query<any>(`SELECT SUM(total_value) as spend FROM purchase_orders WHERE org_id = '${orgId}'`);

        // 2. Pending Orders
        const pendingRes = await query<any>(`SELECT COUNT(*) as count FROM purchase_orders WHERE org_id = '${orgId}' AND status = 'PENDING_APPROVAL'`);

        // 3. Stock Health
        const stockRes = await query<any>(`
            SELECT COUNT(*) as total, SUM(CASE WHEN current_stock > rop_level_2 THEN 1 ELSE 0 END) as healthy 
            FROM inventory i 
            JOIN entities e ON i.warehouse_id = e.id 
            WHERE e.org_id = '${orgId}'
        `);

        const total = parseInt(stockRes.data?.[0]?.total || "0");
        const healthy = parseInt(stockRes.data?.[0]?.healthy || "0");
        const healthPercent = total > 0 ? Math.round((healthy / total) * 100) : 100;

        setMetrics({
            totalSpend: `₹${(spendRes.data?.[0]?.spend || 0).toLocaleString()}`,
            pendingOrders: pendingRes.data?.[0]?.count?.toString() || "0",
            stockHealth: `${healthPercent}%`
        });
    };

    const fetchOrgDetails = async () => {
        if (!orgId) return;
        const res = await query<any>(`SELECT name FROM organizations WHERE id = '${orgId}'`);
        if (res.success && res.data?.[0]) {
            setOrgName(res.data[0].name);
        }
    };

    const fetchUsers = async () => {
        if (!orgId) return;
        const res = await query<any>(`
            SELECT 
                u.*, 
                (SELECT COUNT(*) FROM user_site_access WHERE user_id = u.id) as site_count 
            FROM users u 
            WHERE u.org_id = '${orgId}' 
            ORDER BY u.created_at DESC
        `);
        if (res.success && res.data) {
            setUsers(res.data);
        }
    };

    const fetchEntities = async () => {
        setIsLoading(true);
        const sql = orgId
            ? `SELECT * FROM entities WHERE org_id = '${orgId}' ORDER BY created_at DESC`
            : "SELECT * FROM entities ORDER BY created_at DESC";

        const res = await query<any>(sql);
        if (res.success && res.data) {
            // Map DB fields to Component fields
            const mapped = res.data.map((item: any) => ({
                id: item.id,
                name: item.name,
                type: item.type,
                entityCode: item.entity_code || "",
                location: item.city_region || "",
                address: item.physical_address || "",
                isIndependent: item.is_sourcing_independent,
                billTo: item.default_bill_to_id ? "Custom" : "Parent Org",
                shipTo: item.default_ship_to_id ? "Custom" : "Central WH"
            }));
            setEntities(mapped);
        }
        setIsLoading(false);
    };

    useEffect(() => {
        setIsMounted(true);
        fetchOrgDetails();
        fetchEntities();
        fetchMetrics();
    }, [orgId]);

    useEffect(() => {
        if (activeTab === "users") {
            fetchUsers();
        }
    }, [activeTab, orgId]);

    if (!isMounted) return null;

    const handleEdit = (entity: Entity) => {
        setSelectedEntity(entity);
        setDefaultType(undefined);
        setIsModalOpen(true);
    };

    const handleCreateNew = () => {
        setSelectedEntity(null);
        setDefaultType(undefined);
        setIsModalOpen(true);
    };

    const handleCreateWarehouse = () => {
        setSelectedEntity(null);
        setDefaultType('WAREHOUSE');
        setIsModalOpen(true);
    };

    return (
        <div className="space-y-8 pb-20">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-3xl bg-brand-500/10 text-brand-400">
                        <Layers size={24} />
                    </div>
                    <div>
                        <h1 className="font-heading text-3xl font-bold tracking-tight text-white uppercase italic">{orgName}</h1>
                        <p className="text-white/40">Multi-Entity Sourcing & Hierarchy Control {isSuperAdmin && <span className="text-brand-400 font-bold ml-2">(SUPER ADMIN ACCESS)</span>}</p>
                    </div>
                </div>
                {(isSuperAdmin || userRole === "ORG_ADMIN") && (
                    <div className="flex gap-3">
                        {isSuperAdmin && organizations.length > 0 && (
                            <select
                                value={currentOrgId || ""}
                                onChange={(e) => {
                                    const newOrgId = e.target.value;
                                    setCurrentOrgId(newOrgId);
                                    const org = organizations.find(o => o.id === newOrgId);
                                    if (org) setOrgName(org.name);
                                }}
                                className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white focus:border-brand-500/50 outline-none"
                            >
                                {organizations.map(org => (
                                    <option key={org.id} value={org.id}>{org.name}</option>
                                ))}
                            </select>
                        )}
                        <button
                            onClick={handleCreateNew}
                            className="premium-gradient flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold shadow-lg shadow-brand-500/20 active:scale-95 transition-transform"
                        >
                            <Plus size={18} />
                            <span>Setup New Entity</span>
                        </button>
                    </div>
                )}
            </div>

            <nav className="flex items-center gap-1 rounded-2xl bg-white/5 p-1 backdrop-blur-md">
                {[
                    ...(isSuperAdmin ? [{ id: "organizations", label: "Organizations", icon: Building2 }] : []),
                    { id: "entities", label: "Hierarchy & Entities", icon: Layers },
                    { id: "catalog", label: "Material Catalog", icon: ShoppingBag },
                    { id: "contracts", label: "Vendor Contracts", icon: FileText },
                    { id: "suppliers", label: "Supplier Network", icon: MapPin },
                    { id: "users", label: "Users & Access", icon: Users },
                    ...(!isSuperAdmin ? [{ id: "settings", label: "Org Settings", icon: Settings2 }] : []),
                ].map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={cn(
                            "flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition-all duration-200",
                            activeTab === tab.id
                                ? "bg-brand-500 text-white shadow-lg shadow-brand-500/20"
                                : "text-white/40 hover:bg-white/5 hover:text-white"
                        )}
                    >
                        <tab.icon size={14} />
                        <span>{tab.label}</span>
                    </button>
                ))}
            </nav>

            <AnimatePresence mode="wait">
                {activeTab === "organizations" && isSuperAdmin && (
                    <motion.div
                        key="organizations"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        className="space-y-6"
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-bold text-white">Client Organizations</h2>
                                <p className="text-sm text-white/40">Enterprises using the Aradhya Global Services platform</p>
                            </div>
                            <button
                                onClick={() => setIsOrgModalOpen(true)}
                                className="premium-gradient flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold shadow-lg shadow-brand-500/20"
                            >
                                <Plus size={18} />
                                <span>Add Organization</span>
                            </button>
                        </div>

                        <div className="grid gap-4">
                            {organizations.length === 0 ? (
                                <div className="p-12 text-center rounded-[2rem] border border-dashed border-white/10 bg-white/5">
                                    <Building2 size={48} className="mx-auto mb-4 text-white/10" />
                                    <h3 className="text-lg font-bold text-white/60 mb-2">No Organizations Yet</h3>
                                    <p className="text-sm text-white/30 mb-4">Add your first client organization to start.</p>
                                </div>
                            ) : (
                                organizations.map((org) => (
                                    <div key={org.id} className="glass-panel p-6 rounded-3xl flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-400">
                                                <Building2 size={24} />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-white">{org.name}</h4>
                                                <p className="text-[11px] text-white/30">ID: {org.id}</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => {
                                                setCurrentOrgId(org.id);
                                                setOrgName(org.name);
                                                setActiveTab("entities");
                                            }}
                                            className="flex items-center gap-2 rounded-xl bg-brand-500/10 px-4 py-2 text-sm font-bold text-brand-400 hover:bg-brand-500 hover:text-white transition-colors"
                                        >
                                            <span>Manage Entities</span>
                                            <ChevronRight size={16} />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </motion.div>
                )}

                {activeTab === "entities" && (
                    <motion.div
                        key="entities"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        className="space-y-8"
                    >
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                            <div className="glass-panel p-6 bg-brand-500/5">
                                <span className="text-[10px] font-bold uppercase tracking-widest text-white/20">Org Total Spend</span>
                                <div className="mt-2 flex items-center justify-between">
                                    <div className="text-2xl font-bold text-white tracking-tight">{metrics.totalSpend}</div>
                                    <TrendingUp size={20} className="text-brand-400" />
                                </div>
                            </div>
                            <div className="glass-panel p-6 bg-brand-500/5">
                                <span className="text-[10px] font-bold uppercase tracking-widest text-white/20">Network Stock Health</span>
                                <div className="mt-2 flex items-center justify-between">
                                    <div className="text-2xl font-bold text-white tracking-tight">{metrics.stockHealth}</div>
                                    <Activity size={20} className="text-green-400" />
                                </div>
                            </div>
                            <div className="glass-panel p-6 bg-brand-500/5">
                                <span className="text-[10px] font-bold uppercase tracking-widest text-white/20">Pending Approvals</span>
                                <div className="mt-2 flex items-center justify-between">
                                    <div className="text-2xl font-bold text-white tracking-tight">{metrics.pendingOrders}</div>
                                    <AlertCircle size={20} className="text-orange-400" />
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
                            <div className="lg:col-span-2 space-y-4">
                                <div className="mb-2 flex items-center justify-between px-2">
                                    <span className="text-[10px] font-bold uppercase tracking-widest text-white/30">
                                        Active Hierarchy: {orgName} Root
                                    </span>
                                    <div className="flex items-center gap-4">
                                        <button
                                            onClick={handleCreateWarehouse}
                                            className="text-[10px] font-bold text-brand-400 hover:text-brand-300 flex items-center gap-1 transition-colors"
                                        >
                                            <Plus size={10} />
                                            <span>Add Warehouse</span>
                                        </button>
                                        <span className="text-[10px] font-bold text-brand-400 hover:underline cursor-pointer">View Visual Map</span>
                                    </div>
                                </div>
                                {entities.map((entity) => (
                                    <EntityCard key={entity.id} entity={entity} onEdit={handleEdit} orgId={orgId || undefined} showManageButton={(isSuperAdmin || userRole === "ORG_ADMIN")} />
                                ))}

                                {entities.length === 0 && !isLoading && (
                                    <div className="p-12 text-center rounded-[2rem] border border-dashed border-white/5 bg-white/5">
                                        <Building2 size={40} className="mx-auto mb-4 text-white/10" />
                                        <p className="text-white/30 text-sm">No entities configured for this organization.</p>
                                    </div>
                                )}
                            </div>

                            <aside className="space-y-6">
                                <div className="glass-panel p-6 rounded-[2rem] space-y-6">
                                    <h3 className="text-sm font-bold uppercase tracking-widest text-white/40">Financial Routing Matrix</h3>
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                                                <span className="text-xs text-white/60">Entity Default</span>
                                            </div>
                                            <span className="text-[10px] font-bold text-white/40">Billed to: <span className="text-white">Organization</span></span>
                                        </div>
                                        <div className="h-px bg-white/5" />
                                        <p className="text-[10px] text-white/20 italic leading-relaxed">
                                            All child entities inherit global billing rules unless overridden.
                                        </p>
                                    </div>
                                </div>
                            </aside>
                        </div>
                    </motion.div>
                )}

                {activeTab === "catalog" && (
                    <motion.div
                        key="catalog"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        className="space-y-6"
                    >
                        <CatalogManager orgId={orgId || ""} readOnly={isSuperAdmin} />
                    </motion.div>
                )}

                {activeTab === "contracts" && orgId && (
                    <motion.div
                        key="contracts"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        className="space-y-6"
                    >
                        <ContractManager orgId={orgId} />
                    </motion.div>
                )}

                {activeTab === "suppliers" && (
                    <motion.div
                        key="suppliers"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        className="space-y-6"
                    >
                        <SupplierManagement readOnly={isSuperAdmin} />
                    </motion.div>
                )}

                {activeTab === "users" && (
                    <motion.div
                        key="users"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        className="space-y-6"
                    >
                        <div className="flex items-center justify-between">
                            <h3 className="text-xl font-bold text-white">Identity Management <span className="text-white/20 font-light ml-2">Access Control</span></h3>
                            <button
                                onClick={() => {
                                    if (!orgId) {
                                        alert("Please select an organization first using the dropdown at the top of the page.");
                                        return;
                                    }
                                    setIsInviteModalOpen(true);
                                }}
                                className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white shadow-xl shadow-brand-500/20 transition-all hover:scale-[1.02] active:scale-95"
                            >
                                <Plus size={14} />
                                <span>Invite User</span>
                            </button>
                        </div>

                        <div className="glass-panel overflow-hidden rounded-[2.5rem]">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="border-b border-white/5 bg-white/5 text-[10px] uppercase tracking-widest text-white/30">
                                            <th className="px-8 py-4 font-bold">Member Name</th>
                                            <th className="px-8 py-4 font-bold">Email Address</th>
                                            <th className="px-8 py-4 font-bold">Portal Role</th>
                                            <th className="px-8 py-4 font-bold">Site Access</th>
                                            <th className="px-8 py-4 font-bold">Status</th>
                                            <th className="px-8 py-4 font-bold text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {users.map((user, i) => (
                                            <tr key={i} className="group hover:bg-white/[0.02] transition-colors">
                                                <td className="px-8 py-5">
                                                    <span className="font-bold text-white">{user.full_name}</span>
                                                </td>
                                                <td className="px-8 py-5 text-sm text-white/40">{user.email}</td>
                                                <td className="px-8 py-5">
                                                    <span className={cn(
                                                        "rounded-full px-2 py-0.5 text-[9px] font-bold tracking-widest bg-white/5",
                                                        user.role === 'ORG_ADMIN' ? "text-brand-400" : "text-white/40"
                                                    )}>
                                                        {user.role}
                                                    </span>
                                                </td>
                                                <td className="px-8 py-5">
                                                    <div className="flex items-center gap-2">
                                                        <Building2 size={12} className="text-white/20" />
                                                        <span className="text-[10px] font-bold text-white/60">
                                                            {user.role === 'ORG_ADMIN' || user.site_count == 0 ? "All Sites" : `${user.site_count} Sites`}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-5">
                                                    <div className="flex items-center gap-2">
                                                        <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
                                                        <span className="text-[10px] font-bold text-white/30 uppercase">Active</span>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-5 text-right">
                                                    <button className="text-white/20 hover:text-white"><MoreVertical size={16} /></button>
                                                </td>
                                            </tr>
                                        ))}
                                        {users.length === 0 && (
                                            <tr>
                                                <td colSpan={5} className="px-8 py-20 text-center text-white/20 text-xs font-bold uppercase tracking-widest">
                                                    No team members found
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </motion.div>
                )}

                {activeTab === "settings" && (
                    <motion.div
                        key="settings"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        className="space-y-6"
                    >
                        <OrganizationSettings orgId={orgId || undefined} />
                    </motion.div>
                )}
            </AnimatePresence>

            <EntityModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={() => {
                    setIsModalOpen(false);
                    fetchEntities();
                }}
                entity={selectedEntity}
                warehouses={entities.filter(e => e.type === 'WAREHOUSE')}
                defaultType={defaultType}
                orgId={orgId || undefined}
            />

            <UserInviteModal
                isOpen={isInviteModalOpen}
                onClose={() => setIsInviteModalOpen(false)}
                onInvite={() => {
                    fetchUsers();
                    setIsInviteModalOpen(false);
                }}
                orgId={orgId || undefined}
            />

            <OrganizationModal
                isOpen={isOrgModalOpen}
                onClose={() => setIsOrgModalOpen(false)}
                onSave={() => {
                    // Refresh organizations list
                    query<any>("SELECT id, name FROM organizations ORDER BY created_at ASC").then(res => {
                        if (res.success && res.data) {
                            setOrganizations(res.data);
                        }
                    });
                }}
            />
        </div>
    );
}

"use client";

import React, { useState, useEffect } from "react";
import {
    Search,
    Plus,
    MoreVertical,
    Globe,
    Building2,
    Check,
    X,
    Filter,
    Shield,
    AlertCircle,
    UploadCloud,
    Trash2,
    Tag,
    User,
    Mail,
    Edit3
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { query } from "@/lib/db";
import { motion, AnimatePresence } from "framer-motion";

interface CatalogManagerProps {
    orgId: string;
    readOnly?: boolean;
}

interface CategoryOwner {
    id?: string;
    category: string;
    owner_name: string;
    owner_email: string;
}

export const CatalogManager = ({ orgId, readOnly = false }: CatalogManagerProps) => {
    const [activeSubTab, setActiveSubTab] = useState<'materials' | 'categoryOwners'>('materials');
    const [products, setProducts] = useState<any[]>([]);
    const [sites, setSites] = useState<any[]>([]);
    const [suppliers, setSuppliers] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedItem, setSelectedItem] = useState<any | null>(null);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

    // Category Owners state
    const [categoryOwners, setCategoryOwners] = useState<CategoryOwner[]>([]);
    const [distinctCategories, setDistinctCategories] = useState<string[]>([]);
    const [isOwnerModalOpen, setIsOwnerModalOpen] = useState(false);
    const [editingOwner, setEditingOwner] = useState<CategoryOwner | null>(null);
    const [ownerFormData, setOwnerFormData] = useState<CategoryOwner>({ category: '', owner_name: '', owner_email: '' });

    const fetchData = async () => {
        setIsLoading(true);
        // 1. Fetch products
        const prodRes = await query<any>(`
            SELECT p.*, e.name as site_name 
            FROM products p 
            LEFT JOIN entities e ON p.site_id = e.id 
            WHERE p.org_id = '${orgId}'
            ORDER BY p.created_at DESC
        `);

        // 2. Fetch sites
        const siteRes = await query<any>(`SELECT id, name FROM entities WHERE org_id = '${orgId}'`);

        // 3. Fetch suppliers
        const supplierRes = await query<any>(`SELECT id, name FROM suppliers ORDER BY name ASC`);

        if (prodRes.success) setProducts(prodRes.data || []);
        if (siteRes.success) setSites(siteRes.data || []);
        if (supplierRes.success) setSuppliers(supplierRes.data || []);

        // Get distinct categories for new owner assignment
        if (prodRes.success && prodRes.data) {
            const cats = [...new Set(prodRes.data.map((p: any) => p.category).filter(Boolean))];
            setDistinctCategories(cats as string[]);
        }

        setIsLoading(false);
    };

    const fetchCategoryOwners = async () => {
        const res = await query<any>(`SELECT * FROM category_owners ORDER BY category ASC`);
        if (res.success) {
            setCategoryOwners(res.data || []);
        }
    };

    const handleSaveOwner = async () => {
        if (!ownerFormData.category || !ownerFormData.owner_name || !ownerFormData.owner_email) {
            alert('Please fill all fields');
            return;
        }

        const safeName = ownerFormData.owner_name.replace(/'/g, "''");
        const safeEmail = ownerFormData.owner_email.replace(/'/g, "''");
        const safeCat = ownerFormData.category.replace(/'/g, "''");

        let sql: string;
        if (editingOwner && editingOwner.id) {
            sql = `UPDATE category_owners SET category = '${safeCat}', owner_name = '${safeName}', owner_email = '${safeEmail}' WHERE id = '${editingOwner.id}'`;
        } else {
            sql = `INSERT INTO category_owners (category, owner_name, owner_email) VALUES ('${safeCat}', '${safeName}', '${safeEmail}')`;
        }

        const res = await query(sql);
        if (res.success) {
            setIsOwnerModalOpen(false);
            setEditingOwner(null);
            setOwnerFormData({ category: '', owner_name: '', owner_email: '' });
            fetchCategoryOwners();
        } else {
            alert('Error saving: ' + res.error);
        }
    };

    const handleDeleteOwner = async (id: string, category: string) => {
        if (!confirm(`Delete category owner for "${category}"?`)) return;
        const res = await query(`DELETE FROM category_owners WHERE id = '${id}'`);
        if (res.success) {
            fetchCategoryOwners();
        }
    };

    const startEditOwner = (owner: CategoryOwner) => {
        setEditingOwner(owner);
        setOwnerFormData({ category: owner.category, owner_name: owner.owner_name, owner_email: owner.owner_email });
        setIsOwnerModalOpen(true);
    };

    const startAddOwner = () => {
        setEditingOwner(null);
        setOwnerFormData({ category: '', owner_name: '', owner_email: '' });
        setIsOwnerModalOpen(true);
    };

    const updatePreferredSupplier = async (productId: string, supplierId: string | null) => {
        const sql = `UPDATE products SET preferred_supplier_id = ${supplierId ? `'${supplierId}'` : 'NULL'} WHERE id = '${productId}'`;
        const res = await query(sql);
        if (res.success) fetchData();
    };

    const toggleVisibility = async (productId: string, currentStatus: boolean, siteId: string | null) => {
        const newStatus = !currentStatus;
        // If changing to org-wide, siteId becomes null. 
        const sql = `UPDATE products SET is_site_specific = ${newStatus}, site_id = ${newStatus ? (siteId ? `'${siteId}'` : 'NULL') : 'NULL'} WHERE id = '${productId}'`;
        const res = await query(sql);
        if (res.success) {
            fetchData();
        }
    };

    const changeSite = async (productId: string, newSiteId: string) => {
        const sql = `UPDATE products SET site_id = '${newSiteId}', is_site_specific = TRUE WHERE id = '${productId}'`;
        const res = await query(sql);
        if (res.success) {
            setSelectedItem(null);
            fetchData();
        }
    };

    const deleteProduct = async (productId: string, materialCode: string) => {
        if (!confirm(`Are you sure you want to delete material ${materialCode}? This will also remove associated inventory records.`)) return;

        const sql = `DELETE FROM products WHERE id = '${productId}'`;
        const res = await query(sql);
        if (res.success) {
            fetchData();
        } else {
            alert("Delete failed: " + res.error);
        }
    };

    const deleteSelected = async () => {
        if (selectedIds.size === 0) return;
        if (!confirm(`Are you sure you want to delete ${selectedIds.size} selected materials? This is permanent.`)) return;

        const ids = Array.from(selectedIds).map(id => `'${id}'`).join(',');
        const sql = `DELETE FROM products WHERE id IN (${ids})`;
        const res = await query(sql);
        if (res.success) {
            setSelectedIds(new Set());
            fetchData();
        } else {
            alert("Bulk delete failed: " + res.error);
        }
    };

    const toggleSelectAll = () => {
        if (selectedIds.size === filteredProducts.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(filteredProducts.map(p => p.id)));
        }
    };

    const toggleSelect = (id: string) => {
        const next = new Set(selectedIds);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelectedIds(next);
    };

    useEffect(() => {
        if (orgId) {
            fetchData();
            fetchCategoryOwners();
        }
    }, [orgId]);

    const filteredProducts = products.filter(p =>
        p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.material_code.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="space-y-6">
            {/* Sub-tab navigation */}
            <div className="flex items-center gap-1 rounded-xl bg-white/5 p-1 w-fit">
                <button
                    onClick={() => setActiveSubTab('materials')}
                    className={cn(
                        "px-5 py-2 rounded-lg text-xs font-bold transition-all",
                        activeSubTab === 'materials' ? "bg-brand-500 text-white shadow-lg" : "text-white/40 hover:text-white"
                    )}
                >
                    Materials
                </button>
                <button
                    onClick={() => setActiveSubTab('categoryOwners')}
                    className={cn(
                        "px-5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2",
                        activeSubTab === 'categoryOwners' ? "bg-brand-500 text-white shadow-lg" : "text-white/40 hover:text-white"
                    )}
                >
                    <Tag size={12} />
                    <span>Category Owners</span>
                </button>
            </div>

            {activeSubTab === 'materials' && (
                <>
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <div>
                            <h3 className="text-xl font-bold text-white">Material Master <span className="text-white/20 font-light ml-2">Private Catalog</span></h3>
                            <p className="text-xs text-white/40">Manage visibility and controls for {products.length} materials</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/20" size={14} />
                                <input
                                    type="text"
                                    placeholder="Search materials..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full md:w-64 rounded-xl border border-white/10 bg-black/20 py-2 pl-9 pr-4 text-xs text-white outline-none focus:border-brand-500/50"
                                />
                            </div>
                            {!readOnly && (
                                <Link
                                    href={`/bulk?orgId=${orgId}`}
                                    className="flex items-center gap-2 rounded-xl border border-brand-500/20 bg-brand-500/5 px-4 py-2 text-xs font-bold text-brand-400 hover:bg-brand-500/10 transition-all"
                                >
                                    <UploadCloud size={14} />
                                    <span>Bulk Upload</span>
                                </Link>
                            )}
                            {!readOnly && selectedIds.size > 0 && (
                                <button
                                    onClick={deleteSelected}
                                    className="flex items-center gap-2 rounded-xl bg-red-500 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-red-500/20 active:scale-95 transition-all"
                                >
                                    <Trash2 size={14} />
                                    <span>Delete ({selectedIds.size})</span>
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="glass-panel overflow-hidden rounded-[2rem]">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="border-b border-white/5 bg-white/5 text-[10px] uppercase tracking-widest text-white/30">
                                        <th className="px-8 py-4 font-bold w-12">
                                            {!readOnly && (
                                                <input
                                                    type="checkbox"
                                                    className="h-4 w-4 rounded border-white/20 bg-white/5 text-brand-500 focus:ring-brand-500 cursor-pointer"
                                                    checked={filteredProducts.length > 0 && selectedIds.size === filteredProducts.length}
                                                    onChange={toggleSelectAll}
                                                />
                                            )}
                                        </th>
                                        <th className="px-8 py-4 font-bold">Material / Code</th>
                                        <th className="px-8 py-4 font-bold">Category</th>
                                        <th className="px-8 py-4 font-bold">Price</th>
                                        <th className="px-8 py-4 font-bold">Visibility Control</th>
                                        <th className="px-8 py-4 font-bold text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {filteredProducts.map((p) => (
                                        <tr key={p.id} className={cn(
                                            "group transition-colors",
                                            selectedIds.has(p.id) ? "bg-brand-500/5" : "hover:bg-white/[0.02]"
                                        )}>
                                            <td className="px-8 py-5 w-12 text-center">
                                                {!readOnly && (
                                                    <input
                                                        type="checkbox"
                                                        className="h-4 w-4 rounded border-white/20 bg-white/5 text-brand-500 focus:ring-brand-500 cursor-pointer"
                                                        checked={selectedIds.has(p.id)}
                                                        onChange={() => toggleSelect(p.id)}
                                                    />
                                                )}
                                            </td>
                                            <td className="px-8 py-5">
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-white">{p.description}</span>
                                                    <span className="text-[10px] text-white/30 font-mono">{p.material_code}</span>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5">
                                                <div className="flex flex-col gap-1">
                                                    <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-white/40 uppercase border border-white/10 w-fit">
                                                        {p.category || "Uncategorized"}
                                                    </span>
                                                    <select
                                                        className="bg-transparent text-[9px] text-white/30 outline-none border-none cursor-pointer hover:text-brand-400 transition-colors disabled:cursor-default disabled:hover:text-white/30"
                                                        value={p.preferred_supplier_id || ""}
                                                        onChange={(e) => updatePreferredSupplier(p.id, e.target.value || null)}
                                                        disabled={readOnly}
                                                    >
                                                        <option value="" className="bg-black text-white/40 italic">Assign Supplier...</option>
                                                        {suppliers.map(s => (
                                                            <option key={s.id} value={s.id} className="bg-black text-white">{s.name}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5">
                                                <div className="flex flex-col">
                                                    <span className="font-medium text-white/60">₹{parseFloat(p.base_price).toLocaleString()}</span>
                                                    <span className="text-[10px] text-white/20 uppercase font-bold">Per {p.uom}</span>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5">
                                                <div className="flex flex-col">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[10px] uppercase font-bold text-white/40">Visibility</span>
                                                        {!readOnly && (
                                                            <button
                                                                onClick={() => toggleVisibility(p.id, p.is_site_specific, p.site_id)}
                                                                className="text-[9px] font-bold text-brand-400 hover:text-brand-300 uppercase underline decoration-brand-400/20 underline-offset-4"
                                                            >
                                                                Toggle
                                                            </button>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className={cn(
                                                            "flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all text-[10px] font-bold uppercase tracking-wider",
                                                            !p.is_site_specific
                                                                ? "bg-green-500/10 border-green-500/20 text-green-400"
                                                                : "bg-blue-500/10 border-blue-500/20 text-blue-400"
                                                        )}>
                                                            {!p.is_site_specific ? <Globe size={12} /> : <Building2 size={12} />}
                                                            <span>{!p.is_site_specific ? "Organization Wide" : p.site_name || "Site Specific"}</span>
                                                        </span>
                                                        {p.is_site_specific && !readOnly && (
                                                            <button
                                                                onClick={() => setSelectedItem(p)}
                                                                className="text-[10px] font-bold text-white/20 hover:text-white transition-colors"
                                                            >
                                                                Change Site
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    {!readOnly && (
                                                        <button
                                                            onClick={() => deleteProduct(p.id, p.material_code)}
                                                            className="p-3 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-xl transition-all active:scale-95 flex items-center gap-2"
                                                        >
                                                            <Trash2 size={16} />
                                                            <span className="text-[10px] font-bold uppercase">Delete</span>
                                                        </button>
                                                    )}
                                                    <button className="p-2 text-white/20 hover:text-white"><MoreVertical size={16} /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {filteredProducts.length === 0 && !isLoading && (
                                        <tr>
                                            <td colSpan={6} className="px-8 py-20 text-center text-white/20 text-xs font-bold uppercase tracking-widest">
                                                No materials found in catalog
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Site Selection Modal (Minimal) */}
                    <AnimatePresence>
                        {selectedItem && (
                            <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
                                <motion.div
                                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                    className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                                    onClick={() => setSelectedItem(null)}
                                />
                                <motion.div
                                    initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                                    className="glass-panel relative w-full max-w-md p-8 rounded-[2.5rem]"
                                >
                                    <h4 className="text-xl font-bold text-white mb-2">Change Site Visibility</h4>
                                    <p className="text-sm text-white/40 mb-6 font-medium italic">Assign &quot;{selectedItem.description}&quot; to a specific entity.</p>

                                    <div className="space-y-2">
                                        {sites.map(site => (
                                            <button
                                                key={site.id}
                                                onClick={() => changeSite(selectedItem.id, site.id)}
                                                className={cn(
                                                    "w-full flex items-center justify-between p-4 rounded-2xl border transition-all text-sm font-bold",
                                                    selectedItem.site_id === site.id
                                                        ? "bg-brand-500/10 border-brand-500/50 text-white"
                                                        : "bg-white/5 border-white/5 text-white/40 hover:bg-white/10 hover:text-white"
                                                )}
                                            >
                                                <span>{site.name}</span>
                                                {selectedItem.site_id === site.id && <Check size={16} className="text-brand-400" />}
                                            </button>
                                        ))}
                                    </div>

                                    <button
                                        onClick={() => setSelectedItem(null)}
                                        className="mt-8 w-full py-4 text-xs font-bold uppercase tracking-widest text-white/40 hover:text-white"
                                    >
                                        Close
                                    </button>
                                </motion.div>
                            </div>
                        )}
                    </AnimatePresence>
                </>
            )}

            {/* Category Owners Tab */}
            {activeSubTab === 'categoryOwners' && (
                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-xl font-bold text-white">Category Owners <span className="text-white/20 font-light ml-2">Approval Workflow</span></h3>
                            <p className="text-xs text-white/40">Assign responsible owners for each material category for PR approvals</p>
                        </div>
                        {!readOnly && (
                            <button
                                onClick={startAddOwner}
                                className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-brand-500/20 active:scale-95 transition-all"
                            >
                                <Plus size={14} />
                                <span>Add Category Owner</span>
                            </button>
                        )}
                    </div>

                    <div className="glass-panel overflow-hidden rounded-[2rem]">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b border-white/5 bg-white/5 text-[10px] uppercase tracking-widest text-white/30">
                                    <th className="px-8 py-4 font-bold">Category</th>
                                    <th className="px-8 py-4 font-bold">Owner Name</th>
                                    <th className="px-8 py-4 font-bold">Owner Email</th>
                                    <th className="px-8 py-4 font-bold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {categoryOwners.map((owner) => (
                                    <tr key={owner.id} className="group hover:bg-white/[0.02] transition-colors">
                                        <td className="px-8 py-5">
                                            <div className="flex items-center gap-3">
                                                <div className="h-8 w-8 rounded-xl bg-brand-500/10 flex items-center justify-center text-brand-400">
                                                    <Tag size={14} />
                                                </div>
                                                <span className="font-bold text-white uppercase text-sm">{owner.category}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-5">
                                            <div className="flex items-center gap-2">
                                                <User size={14} className="text-white/20" />
                                                <span className="text-white/80">{owner.owner_name}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-5">
                                            <div className="flex items-center gap-2">
                                                <Mail size={14} className="text-white/20" />
                                                <span className="text-white/60 text-sm">{owner.owner_email}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-5 text-right">
                                            {!readOnly && (
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        onClick={() => startEditOwner(owner)}
                                                        className="p-2 rounded-lg bg-white/5 text-white/40 hover:bg-blue-500/10 hover:text-blue-400 transition-all"
                                                    >
                                                        <Edit3 size={14} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteOwner(owner.id!, owner.category)}
                                                        className="p-2 rounded-lg bg-white/5 text-white/40 hover:bg-red-500/10 hover:text-red-400 transition-all"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {categoryOwners.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="px-8 py-20 text-center">
                                            <Tag size={40} className="mx-auto mb-4 text-white/10" />
                                            <p className="text-white/30 text-sm">No category owners configured yet</p>
                                            <p className="text-white/20 text-xs mt-1">Add owners to enable category-based PR approvals</p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Category Owner Modal */}
            <AnimatePresence>
                {isOwnerModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
                        <motion.div
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                            onClick={() => { setIsOwnerModalOpen(false); setEditingOwner(null); }}
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                            className="glass-panel relative w-full max-w-md p-8 rounded-[2.5rem]"
                        >
                            <h4 className="text-xl font-bold text-white mb-2">{editingOwner ? 'Edit' : 'Add'} Category Owner</h4>
                            <p className="text-sm text-white/40 mb-6">Assign a responsible person for a material category.</p>

                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Category</label>
                                    <select
                                        value={ownerFormData.category}
                                        onChange={(e) => setOwnerFormData({ ...ownerFormData, category: e.target.value })}
                                        className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white focus:border-brand-500/50 outline-none appearance-none"
                                    >
                                        <option value="">Select Category...</option>
                                        {distinctCategories.map((cat) => (
                                            <option key={cat} value={cat}>{cat}</option>
                                        ))}
                                    </select>
                                    <p className="text-[10px] text-white/20 ml-1">Or enter a new category:</p>
                                    <input
                                        type="text"
                                        value={ownerFormData.category}
                                        onChange={(e) => setOwnerFormData({ ...ownerFormData, category: e.target.value })}
                                        placeholder="e.g. PPE, MRO, Consumables"
                                        className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white focus:border-brand-500/50 outline-none"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Owner Name</label>
                                    <div className="relative">
                                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={16} />
                                        <input
                                            type="text"
                                            value={ownerFormData.owner_name}
                                            onChange={(e) => setOwnerFormData({ ...ownerFormData, owner_name: e.target.value })}
                                            placeholder="e.g. Rajesh Kumar"
                                            className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 pl-11 text-sm text-white focus:border-brand-500/50 outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-white/30 ml-1">Owner Email</label>
                                    <div className="relative">
                                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={16} />
                                        <input
                                            type="email"
                                            value={ownerFormData.owner_email}
                                            onChange={(e) => setOwnerFormData({ ...ownerFormData, owner_email: e.target.value })}
                                            placeholder="owner@company.com"
                                            className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 pl-11 text-sm text-white focus:border-brand-500/50 outline-none"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="flex gap-4 mt-8">
                                <button
                                    onClick={() => { setIsOwnerModalOpen(false); setEditingOwner(null); }}
                                    className="flex-1 py-4 rounded-2xl bg-white/5 text-sm font-bold text-white/40 hover:bg-white/10 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSaveOwner}
                                    disabled={!ownerFormData.category || !ownerFormData.owner_name || !ownerFormData.owner_email}
                                    className="flex-[2] py-4 rounded-2xl bg-brand-500 text-sm font-bold text-white shadow-xl shadow-brand-500/20 active:scale-95 transition-all disabled:opacity-50"
                                >
                                    {editingOwner ? 'Save Changes' : 'Add Owner'}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};


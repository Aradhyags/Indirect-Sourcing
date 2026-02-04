"use client";

import React, { useState, useEffect } from "react";
import {
    Store,
    Plus,
    Search,
    Mail,
    Phone,
    FileText,
    X,
    Check,
    Loader2,
    Edit2,
    ChevronRight,
    MapPin,
    Building,
    CreditCard,
    User
} from "lucide-react";
import { cn } from "@/lib/utils";
import { query } from "@/lib/db";
import Link from "next/link";

interface Supplier {
    id: string;
    name: string;
    email: string;
    phone: string;
    category: string;
    contact_person: string;
    street: string;
    area: string;
    city: string;
    state: string;
    pin: string;
    gst_number: string;
    pan_number: string;
    bank_name: string;
    bank_account: string;
    bank_ifsc: string;
    rating: number;
    created_at: string;
    contract_count?: number;
}

const defaultFormData = {
    name: "",
    email: "",
    phone: "",
    category: "General",
    contact_person: "",
    street: "",
    area: "",
    city: "",
    state: "",
    pin: "",
    gst_number: "",
    pan_number: "",
    bank_name: "",
    bank_account: "",
    bank_ifsc: "",
};

export default function AggregatorVendorsPage() {
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [showModal, setShowModal] = useState(false);
    const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
    const [activeTab, setActiveTab] = useState<"basic" | "address" | "statutory" | "bank">("basic");

    const [formData, setFormData] = useState(defaultFormData);
    const [formError, setFormError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        fetchSuppliers();
    }, []);

    const fetchSuppliers = async () => {
        setIsLoading(true);
        const res = await query<any>(`
            SELECT s.*,
                (SELECT COUNT(*) FROM vendor_contracts WHERE vendor_id = s.id) as contract_count
            FROM suppliers s
            ORDER BY s.created_at DESC
        `);
        if (res.success && res.data) {
            setSuppliers(res.data);
        }
        setIsLoading(false);
    };

    const openCreateModal = () => {
        setEditingSupplier(null);
        setFormData(defaultFormData);
        setFormError(null);
        setActiveTab("basic");
        setShowModal(true);
    };

    const openEditModal = (supplier: Supplier) => {
        setEditingSupplier(supplier);
        setFormData({
            name: supplier.name || "",
            email: supplier.email || "",
            phone: supplier.phone || "",
            category: supplier.category || "General",
            contact_person: supplier.contact_person || "",
            street: supplier.street || "",
            area: supplier.area || "",
            city: supplier.city || "",
            state: supplier.state || "",
            pin: supplier.pin || "",
            gst_number: supplier.gst_number || "",
            pan_number: supplier.pan_number || "",
            bank_name: supplier.bank_name || "",
            bank_account: supplier.bank_account || "",
            bank_ifsc: supplier.bank_ifsc || "",
        });
        setFormError(null);
        setActiveTab("basic");
        setShowModal(true);
    };

    const handleSave = async () => {
        if (!formData.name.trim()) {
            setFormError("Vendor name is required");
            return;
        }

        setIsSaving(true);
        setFormError(null);

        try {
            // Escape single quotes to prevent SQL injection
            const escape = (val: string) => val.replace(/'/g, "''");

            if (editingSupplier) {
                const result = await query(`
                    UPDATE suppliers SET 
                        name = '${escape(formData.name)}',
                        email = '${escape(formData.email)}',
                        phone = '${escape(formData.phone)}',
                        category = '${escape(formData.category)}',
                        contact_person = '${escape(formData.contact_person)}',
                        street = '${escape(formData.street)}',
                        area = '${escape(formData.area)}',
                        city = '${escape(formData.city)}',
                        state = '${escape(formData.state)}',
                        pin = '${escape(formData.pin)}',
                        gst_number = '${escape(formData.gst_number)}',
                        pan_number = '${escape(formData.pan_number)}',
                        bank_name = '${escape(formData.bank_name)}',
                        bank_account = '${escape(formData.bank_account)}',
                        bank_ifsc = '${escape(formData.bank_ifsc)}'
                    WHERE id = '${editingSupplier.id}'
                `);
                console.log("Update result:", result);
            } else {
                const result = await query(`
                    INSERT INTO suppliers (
                        name, email, phone, category, contact_person,
                        street, area, city, state, pin,
                        gst_number, pan_number, bank_name, bank_account, bank_ifsc
                    ) VALUES (
                        '${escape(formData.name)}',
                        '${escape(formData.email)}',
                        '${escape(formData.phone)}',
                        '${escape(formData.category)}',
                        '${escape(formData.contact_person)}',
                        '${escape(formData.street)}',
                        '${escape(formData.area)}',
                        '${escape(formData.city)}',
                        '${escape(formData.state)}',
                        '${escape(formData.pin)}',
                        '${escape(formData.gst_number)}',
                        '${escape(formData.pan_number)}',
                        '${escape(formData.bank_name)}',
                        '${escape(formData.bank_account)}',
                        '${escape(formData.bank_ifsc)}'
                    )
                `);
                console.log("Insert result:", result);
            }

            setShowModal(false);
            await fetchSuppliers();
        } catch (err: any) {
            console.error("Save error:", err);
            setFormError(err.message || "Failed to save vendor");
        } finally {
            setIsSaving(false);
        }
    };

    const filteredSuppliers = suppliers.filter(s =>
        s.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.gst_number?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const formTabs = [
        { id: "basic", label: "Basic Info", icon: Store },
        { id: "address", label: "Address", icon: MapPin },
        { id: "statutory", label: "Statutory", icon: FileText },
        { id: "bank", label: "Bank Details", icon: CreditCard },
    ];

    return (
        <div className="space-y-6 pb-20">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="font-heading text-3xl font-bold tracking-tight text-white uppercase italic">
                        Vendor Master
                    </h1>
                    <p className="text-white/40">Manage supplier network and onboarding</p>
                </div>
                <button
                    onClick={openCreateModal}
                    className="flex items-center gap-2 rounded-xl bg-orange-500/10 border border-orange-500/30 px-4 py-2.5 text-sm font-bold text-orange-400 hover:bg-orange-500/20 transition-colors"
                >
                    <Plus size={16} />
                    Add Vendor
                </button>
            </div>

            {/* Search */}
            <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                <input
                    type="text"
                    placeholder="Search by name, city, or GST..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full max-w-md rounded-xl bg-white/5 border border-white/10 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-orange-500/50"
                    suppressHydrationWarning
                />
            </div>

            {/* Vendor Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="glass-panel rounded-xl p-4">
                    <span className="text-2xl font-bold text-white">{suppliers.length}</span>
                    <p className="text-xs text-white/40">Total Vendors</p>
                </div>
                <div className="glass-panel rounded-xl p-4">
                    <span className="text-2xl font-bold text-green-400">{suppliers.filter(s => s.gst_number).length}</span>
                    <p className="text-xs text-white/40">GST Registered</p>
                </div>
                <div className="glass-panel rounded-xl p-4">
                    <span className="text-2xl font-bold text-blue-400">{suppliers.filter(s => s.contract_count && s.contract_count > 0).length}</span>
                    <p className="text-xs text-white/40">With Contracts</p>
                </div>
                <div className="glass-panel rounded-xl p-4">
                    <span className="text-2xl font-bold text-amber-400">{suppliers.filter(s => !s.pan_number).length}</span>
                    <p className="text-xs text-white/40">Missing PAN</p>
                </div>
            </div>

            {/* Vendor Table */}
            {isLoading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="animate-spin text-white/30" size={24} />
                </div>
            ) : filteredSuppliers.length === 0 ? (
                <div className="text-center py-12 text-white/40">
                    <Store size={40} className="mx-auto mb-3 opacity-30" />
                    <p>No vendors found</p>
                </div>
            ) : (
                <div className="glass-panel rounded-2xl overflow-hidden">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-white/5 bg-white/[0.02]">
                                <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-widest text-white/40">Vendor</th>
                                <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-widest text-white/40">Contact</th>
                                <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-widest text-white/40">Location</th>
                                <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-widest text-white/40">GST</th>
                                <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-widest text-white/40">Contracts</th>
                                <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-widest text-white/40">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredSuppliers.map((supplier) => (
                                <tr key={supplier.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-3">
                                            <div className="h-9 w-9 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center">
                                                <Store size={16} className="text-orange-400" />
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-white">{supplier.name}</p>
                                                <p className="text-[10px] text-white/40">{supplier.category || "General"}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="space-y-0.5">
                                            {supplier.email && (
                                                <div className="flex items-center gap-1 text-xs text-white/60">
                                                    <Mail size={10} />
                                                    {supplier.email}
                                                </div>
                                            )}
                                            {supplier.phone && (
                                                <div className="flex items-center gap-1 text-xs text-white/60">
                                                    <Phone size={10} />
                                                    {supplier.phone}
                                                </div>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="text-xs text-white/60">
                                            {[supplier.city, supplier.state].filter(Boolean).join(", ") || "—"}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        {supplier.gst_number ? (
                                            <span className="text-xs font-mono text-green-400">{supplier.gst_number}</span>
                                        ) : (
                                            <span className="text-xs text-amber-400">Missing</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="text-sm font-bold text-white">{supplier.contract_count || 0}</span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => openEditModal(supplier)}
                                                className="p-2 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-all"
                                            >
                                                <Edit2 size={14} />
                                            </button>
                                            <Link
                                                href={`/vendor/orders?vendorId=${supplier.id}`}
                                                className="p-2 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-all"
                                            >
                                                <ChevronRight size={14} />
                                            </Link>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Create/Edit Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="glass-panel w-full max-w-2xl rounded-3xl overflow-hidden">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between p-6 border-b border-white/10">
                            <h3 className="text-lg font-bold text-white">
                                {editingSupplier ? "Edit Vendor" : "Onboard New Vendor"}
                            </h3>
                            <button onClick={() => setShowModal(false)} className="text-white/40 hover:text-white">
                                <X size={20} />
                            </button>
                        </div>

                        {/* Tabs */}
                        <div className="flex border-b border-white/10">
                            {formTabs.map((tab) => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id as any)}
                                    className={cn(
                                        "flex-1 flex items-center justify-center gap-2 py-3 text-xs font-bold uppercase tracking-wider transition-colors",
                                        activeTab === tab.id
                                            ? "text-orange-400 border-b-2 border-orange-400 bg-orange-500/5"
                                            : "text-white/40 hover:text-white/60"
                                    )}
                                >
                                    <tab.icon size={14} />
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        {/* Form Content */}
                        <div className="p-6 max-h-[50vh] overflow-y-auto">
                            {activeTab === "basic" && (
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="col-span-2">
                                        <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Vendor Name *</label>
                                        <input
                                            type="text"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            placeholder="e.g. Raj Industrial Supplies"
                                            className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-orange-500/50"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Category</label>
                                        <select
                                            value={formData.category}
                                            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                            className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white outline-none focus:border-orange-500/50"
                                        >
                                            <option value="General" className="bg-[#1a1a1a]">General</option>
                                            <option value="Safety" className="bg-[#1a1a1a]">Safety Equipment</option>
                                            <option value="Industrial" className="bg-[#1a1a1a]">Industrial Supplies</option>
                                            <option value="Office" className="bg-[#1a1a1a]">Office Supplies</option>
                                            <option value="Electrical" className="bg-[#1a1a1a]">Electrical</option>
                                            <option value="Maintenance" className="bg-[#1a1a1a]">Maintenance</option>
                                            <option value="Consumables" className="bg-[#1a1a1a]">Consumables</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Contact Person</label>
                                        <input
                                            type="text"
                                            value={formData.contact_person}
                                            onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                                            placeholder="Mr. Sharma"
                                            className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-orange-500/50"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Email</label>
                                        <input
                                            type="email"
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            placeholder="sales@vendor.com"
                                            className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-orange-500/50"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Phone</label>
                                        <input
                                            type="tel"
                                            value={formData.phone}
                                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                            placeholder="+91 98xxxxx"
                                            className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-orange-500/50"
                                        />
                                    </div>
                                </div>
                            )}

                            {activeTab === "address" && (
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="col-span-2">
                                        <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Street Address</label>
                                        <input
                                            type="text"
                                            value={formData.street}
                                            onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                                            placeholder="123, Industrial Area"
                                            className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-orange-500/50"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Area / Locality</label>
                                        <input
                                            type="text"
                                            value={formData.area}
                                            onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                                            placeholder="Peenya"
                                            className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-orange-500/50"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">City</label>
                                        <input
                                            type="text"
                                            value={formData.city}
                                            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                            placeholder="Bangalore"
                                            className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-orange-500/50"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">State</label>
                                        <input
                                            type="text"
                                            value={formData.state}
                                            onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                                            placeholder="Karnataka"
                                            className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-orange-500/50"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">PIN Code</label>
                                        <input
                                            type="text"
                                            value={formData.pin}
                                            onChange={(e) => setFormData({ ...formData, pin: e.target.value })}
                                            placeholder="560058"
                                            className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-orange-500/50"
                                        />
                                    </div>
                                </div>
                            )}

                            {activeTab === "statutory" && (
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">GST Number</label>
                                        <input
                                            type="text"
                                            value={formData.gst_number}
                                            onChange={(e) => setFormData({ ...formData, gst_number: e.target.value.toUpperCase() })}
                                            placeholder="29XXXXX1234X1Z5"
                                            className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white font-mono placeholder:text-white/30 outline-none focus:border-orange-500/50"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">PAN Number</label>
                                        <input
                                            type="text"
                                            value={formData.pan_number}
                                            onChange={(e) => setFormData({ ...formData, pan_number: e.target.value.toUpperCase() })}
                                            placeholder="XXXXX1234X"
                                            className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white font-mono placeholder:text-white/30 outline-none focus:border-orange-500/50"
                                        />
                                    </div>
                                    <div className="col-span-2 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
                                        <p className="text-xs text-amber-400">
                                            <strong>Note:</strong> GST and PAN are required for processing payments and issuing invoices.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {activeTab === "bank" && (
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="col-span-2">
                                        <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Bank Name</label>
                                        <input
                                            type="text"
                                            value={formData.bank_name}
                                            onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                                            placeholder="HDFC Bank"
                                            className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-orange-500/50"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">Account Number</label>
                                        <input
                                            type="text"
                                            value={formData.bank_account}
                                            onChange={(e) => setFormData({ ...formData, bank_account: e.target.value })}
                                            placeholder="XXXXXXXX1234"
                                            className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white font-mono placeholder:text-white/30 outline-none focus:border-orange-500/50"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs text-white/40 uppercase tracking-wider mb-2">IFSC Code</label>
                                        <input
                                            type="text"
                                            value={formData.bank_ifsc}
                                            onChange={(e) => setFormData({ ...formData, bank_ifsc: e.target.value.toUpperCase() })}
                                            placeholder="HDFC0001234"
                                            className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white font-mono placeholder:text-white/30 outline-none focus:border-orange-500/50"
                                        />
                                    </div>
                                </div>
                            )}

                            {formError && (
                                <div className="mt-4 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2">
                                    {formError}
                                </div>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="flex gap-3 p-6 border-t border-white/10">
                            <button
                                onClick={() => setShowModal(false)}
                                className="flex-1 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white/60 font-medium hover:bg-white/10"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSave}
                                disabled={isSaving}
                                className="flex-1 py-2.5 rounded-xl bg-orange-500 text-white font-bold hover:bg-orange-600 disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                                {editingSupplier ? "Update Vendor" : "Create Vendor"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

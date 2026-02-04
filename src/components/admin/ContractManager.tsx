"use client";

import React, { useState, useEffect } from "react";
import { FileText, Plus, CheckCircle2, XCircle, Clock, Package2, Building2, ChevronRight, Search, Calendar, DollarSign, Pencil, Trash2, Save, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { query } from "@/lib/db";

interface Contract {
    id: string;
    contract_number: string;
    vendor_name: string;
    vendor_id: string;
    status: string;
    start_date: string;
    end_date: string;
    total_value_cap: number;
    utilized_value: number;
    item_count: number;
    payment_terms: string;
}

interface LineItem {
    id: string;
    product_id: string;
    product_name: string;
    material_code: string;
    contracted_price: number;
    min_order_qty: number;
    lead_time_days: number;
}

interface Props {
    orgId?: string;
}

export function ContractManager({ orgId }: Props = {}) {
    const [contracts, setContracts] = useState<Contract[]>([]);
    const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
    const [lineItems, setLineItems] = useState<LineItem[]>([]);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showAddProductModal, setShowAddProductModal] = useState(false);
    const [showEditContractModal, setShowEditContractModal] = useState(false);
    const [editingLineItem, setEditingLineItem] = useState<string | null>(null);
    const [vendors, setVendors] = useState<any[]>([]);
    const [products, setProducts] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [editContractForm, setEditContractForm] = useState({ totalValueCap: "", paymentTerms: "" });
    const [editLineItemForm, setEditLineItemForm] = useState({ contractedPrice: "", minOrderQty: "", leadTimeDays: "" });

    // Form state
    const [formData, setFormData] = useState({
        vendorId: "",
        startDate: "",
        endDate: "",
        totalValueCap: "",
        paymentTerms: "NET30"
    });

    // Multi-select products with individual prices/quantities
    const [selectedProducts, setSelectedProducts] = useState<Record<string, {
        contractedPrice: string;
        minOrderQty: string;
        leadTimeDays: string;
    }>>({});

    useEffect(() => {
        fetchContracts();
        fetchVendors();
        fetchProducts();
    }, [orgId]);

    const fetchContracts = async () => {
        setIsLoading(true);
        // Fetch all contracts for aggregator, or filter by orgId if provided
        const url = orgId ? `/api/contracts?orgId=${orgId}` : `/api/contracts`;
        const res = await fetch(url);
        const data = await res.json();
        if (data.success !== false) {
            setContracts(data.data || data.rows || []);
        }
        setIsLoading(false);
    };

    const fetchVendors = async () => {
        // For aggregator: fetch all suppliers. For customer: filter by orgId
        const sql = orgId
            ? `SELECT id, name, email FROM suppliers WHERE org_id = '${orgId}' ORDER BY name`
            : `SELECT id, name, email FROM suppliers ORDER BY name`;
        const res = await query<any>(sql);
        if (res.success) setVendors(res.data || []);
    };

    const fetchProducts = async () => {
        // For aggregator: fetch all products. For customer: filter by orgId
        const sql = orgId
            ? `SELECT id, description, material_code, base_price FROM products WHERE org_id = '${orgId}' ORDER BY material_code`
            : `SELECT id, description, material_code, base_price FROM products ORDER BY material_code`;
        const res = await query<any>(sql);
        if (res.success) setProducts(res.data || []);
    };

    const fetchLineItems = async (contractId: string) => {
        const res = await fetch(`/api/contracts/line-items?contractId=${contractId}`);
        const data = await res.json();
        if (data.success !== false) {
            setLineItems(data.data || data.rows || []);
        }
    };

    const handleSelectContract = async (contract: Contract) => {
        setSelectedContract(contract);
        await fetchLineItems(contract.id);
    };

    const handleCreateContract = async () => {
        if (!formData.vendorId) {
            alert("Please select a vendor");
            return;
        }

        const res = await fetch("/api/contracts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                orgId: orgId || null, // null for aggregator-owned contracts
                vendorId: formData.vendorId,
                startDate: formData.startDate || null,
                endDate: formData.endDate || null,
                totalValueCap: parseFloat(formData.totalValueCap) || 0,
                paymentTerms: formData.paymentTerms
            })
        });

        const data = await res.json();
        if (data.success) {
            setShowCreateModal(false);
            setFormData({ vendorId: "", startDate: "", endDate: "", totalValueCap: "", paymentTerms: "NET30" });
            fetchContracts();
        } else {
            alert(data.error || "Failed to create contract");
        }
    };

    const handleAddLineItems = async () => {
        if (!selectedContract) {
            alert("No contract selected");
            return;
        }

        const productIds = Object.keys(selectedProducts);
        if (productIds.length === 0) {
            alert("Please select at least one product");
            return;
        }

        // Validate all products have prices
        for (const productId of productIds) {
            if (!selectedProducts[productId].contractedPrice) {
                alert("Please enter a price for all selected products");
                return;
            }
        }

        let successCount = 0;
        let errorMessages: string[] = [];

        for (const productId of productIds) {
            const item = selectedProducts[productId];
            const res = await fetch("/api/contracts/line-items", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    contractId: selectedContract.id,
                    productId: productId,
                    contractedPrice: parseFloat(item.contractedPrice),
                    minOrderQty: parseInt(item.minOrderQty) || 1,
                    leadTimeDays: parseInt(item.leadTimeDays) || 7
                })
            });

            const data = await res.json();
            if (data.success) {
                successCount++;
            } else {
                errorMessages.push(data.error || "Unknown error");
            }
        }

        if (successCount > 0) {
            setShowAddProductModal(false);
            setSelectedProducts({});
            setSearchTerm("");
            fetchLineItems(selectedContract.id);
            fetchContracts();
        }

        if (errorMessages.length > 0) {
            alert(`Added ${successCount} products. Errors: ${errorMessages.join(", ")}`);
        }
    };

    const handleUpdateStatus = async (status: string) => {
        if (!selectedContract) return;

        const res = await fetch("/api/contracts", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                contractId: selectedContract.id,
                status,
                startDate: status === "ACTIVE" ? new Date().toISOString().split("T")[0] : undefined
            })
        });

        const data = await res.json();
        if (data.success) {
            fetchContracts();
            setSelectedContract({ ...selectedContract, status });
        }
    };

    const handleEditContract = () => {
        if (!selectedContract) return;
        setEditContractForm({
            totalValueCap: selectedContract.total_value_cap?.toString() || "",
            paymentTerms: selectedContract.payment_terms || "NET30"
        });
        setShowEditContractModal(true);
    };

    const handleSaveContractEdit = async () => {
        if (!selectedContract) return;

        const res = await fetch("/api/contracts", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                contractId: selectedContract.id,
                totalValueCap: parseFloat(editContractForm.totalValueCap) || 0
            })
        });

        const data = await res.json();
        if (data.success) {
            setShowEditContractModal(false);
            fetchContracts();
            setSelectedContract({ ...selectedContract, total_value_cap: parseFloat(editContractForm.totalValueCap) || 0 });
        } else {
            alert(data.error || "Failed to update contract");
        }
    };

    const handleEditLineItem = (item: LineItem) => {
        setEditingLineItem(item.id);
        setEditLineItemForm({
            contractedPrice: item.contracted_price?.toString() || "",
            minOrderQty: item.min_order_qty?.toString() || "1",
            leadTimeDays: item.lead_time_days?.toString() || "7"
        });
    };

    const handleSaveLineItem = async (itemId: string) => {
        const res = await fetch("/api/contracts/line-items", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                lineItemId: itemId,
                contractedPrice: parseFloat(editLineItemForm.contractedPrice),
                minOrderQty: parseInt(editLineItemForm.minOrderQty),
                leadTimeDays: parseInt(editLineItemForm.leadTimeDays)
            })
        });

        const data = await res.json();
        if (data.success) {
            setEditingLineItem(null);
            if (selectedContract) fetchLineItems(selectedContract.id);
        } else {
            alert(data.error || "Failed to update line item");
        }
    };

    const handleDeleteLineItem = async (itemId: string) => {
        if (!confirm("Are you sure you want to remove this product from the contract?")) return;

        const res = await fetch(`/api/contracts/line-items?id=${itemId}`, {
            method: "DELETE"
        });

        const data = await res.json();
        if (data.success) {
            if (selectedContract) fetchLineItems(selectedContract.id);
            fetchContracts();
        }
    };

    const handleDeleteContract = async () => {
        if (!selectedContract) return;

        const message = lineItems.length > 0
            ? `This contract has ${lineItems.length} line items. Are you sure you want to delete the entire contract?`
            : "Are you sure you want to delete this contract?";

        if (!confirm(message)) return;

        const res = await fetch(`/api/contracts?contractId=${selectedContract.id}`, {
            method: "DELETE"
        });

        const data = await res.json();
        if (data.success) {
            setSelectedContract(null);
            setLineItems([]);
            fetchContracts();
        } else {
            alert(data.error || "Failed to delete contract");
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case "ACTIVE": return "bg-green-500/20 text-green-400 border-green-500/30";
            case "DRAFT": return "bg-gray-500/20 text-gray-400 border-gray-500/30";
            case "PENDING_APPROVAL": return "bg-amber-500/20 text-amber-400 border-amber-500/30";
            case "EXPIRED": return "bg-red-500/20 text-red-400 border-red-500/30";
            default: return "bg-white/10 text-white/60 border-white/20";
        }
    };

    const filteredProducts = products.filter(p =>
        !lineItems.some(li => li.product_id === p.id) &&
        (p.material_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.description?.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold text-white">Vendor Contracts</h2>
                    <p className="text-sm text-white/40">Manage open contracts for auto-release POs</p>
                </div>
                <button
                    onClick={() => setShowCreateModal(true)}
                    className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-bold text-white hover:bg-brand-600 transition-all"
                >
                    <Plus size={16} />
                    New Contract
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Contract List */}
                <div className="lg:col-span-1 space-y-3">
                    {contracts.map((contract) => (
                        <div
                            key={contract.id}
                            onClick={() => handleSelectContract(contract)}
                            className={cn(
                                "glass-panel p-4 rounded-2xl cursor-pointer transition-all",
                                selectedContract?.id === contract.id
                                    ? "border-brand-500/50 bg-brand-500/5"
                                    : "hover:border-white/20"
                            )}
                        >
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-mono text-brand-400">{contract.contract_number}</span>
                                <span className={cn("text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border", getStatusColor(contract.status))}>
                                    {contract.status.replace("_", " ")}
                                </span>
                            </div>
                            <h3 className="text-sm font-bold text-white mb-1">{contract.vendor_name}</h3>
                            <div className="flex items-center gap-4 text-[10px] text-white/40">
                                <span className="flex items-center gap-1">
                                    <Package2 size={10} />
                                    {contract.item_count} items
                                </span>
                                <span className="flex items-center gap-1">
                                    <DollarSign size={10} />
                                    ₹{Number(contract.total_value_cap).toLocaleString()}
                                </span>
                            </div>
                        </div>
                    ))}

                    {contracts.length === 0 && !isLoading && (
                        <div className="glass-panel p-8 rounded-2xl text-center">
                            <FileText size={32} className="mx-auto mb-3 text-white/10" />
                            <p className="text-sm text-white/40">No contracts yet</p>
                        </div>
                    )}
                </div>

                {/* Contract Details */}
                <div className="lg:col-span-2">
                    {selectedContract ? (
                        <div className="glass-panel rounded-2xl overflow-hidden">
                            <div className="p-6 border-b border-white/5">
                                <div className="flex items-center justify-between mb-4">
                                    <div>
                                        <h3 className="text-lg font-bold text-white">{selectedContract.contract_number}</h3>
                                        <p className="text-sm text-white/40">{selectedContract.vendor_name}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {selectedContract.status === "DRAFT" && (
                                            <button
                                                onClick={() => handleUpdateStatus("ACTIVE")}
                                                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-500/10 text-green-400 text-xs font-bold hover:bg-green-500/20"
                                            >
                                                <CheckCircle2 size={14} />
                                                Activate
                                            </button>
                                        )}
                                        {selectedContract.status === "ACTIVE" && (
                                            <button
                                                onClick={() => handleUpdateStatus("TERMINATED")}
                                                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 text-xs font-bold hover:bg-red-500/20"
                                            >
                                                <XCircle size={14} />
                                                Terminate
                                            </button>
                                        )}
                                        <button
                                            onClick={handleDeleteContract}
                                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 text-xs font-bold hover:bg-red-500/20"
                                            title="Delete Contract"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-4 gap-4">
                                    <div className="bg-white/5 rounded-xl p-3">
                                        <span className="text-[10px] text-white/30 uppercase tracking-wider">Status</span>
                                        <p className={cn("text-sm font-bold mt-1",
                                            selectedContract.status === "ACTIVE" ? "text-green-400" : "text-white/60"
                                        )}>
                                            {selectedContract.status}
                                        </p>
                                    </div>
                                    <div className="bg-white/5 rounded-xl p-3 group relative">
                                        <span className="text-[10px] text-white/30 uppercase tracking-wider">Value Cap</span>
                                        <p className="text-sm font-bold text-white mt-1">₹{Number(selectedContract.total_value_cap).toLocaleString()}</p>
                                        <button
                                            onClick={handleEditContract}
                                            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-lg hover:bg-white/10"
                                        >
                                            <Pencil size={12} className="text-white/40" />
                                        </button>
                                    </div>
                                    <div className="bg-white/5 rounded-xl p-3">
                                        <span className="text-[10px] text-white/30 uppercase tracking-wider">Utilized</span>
                                        <p className="text-sm font-bold text-brand-400 mt-1">₹{Number(selectedContract.utilized_value).toLocaleString()}</p>
                                    </div>
                                    <div className="bg-white/5 rounded-xl p-3">
                                        <span className="text-[10px] text-white/30 uppercase tracking-wider">Payment</span>
                                        <p className="text-sm font-bold text-white mt-1">{selectedContract.payment_terms}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Line Items */}
                            <div className="p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h4 className="text-sm font-bold text-white/60 uppercase tracking-wider">Contract Items</h4>
                                    <button
                                        onClick={() => setShowAddProductModal(true)}
                                        className="flex items-center gap-1 text-xs text-brand-400 hover:text-brand-300"
                                    >
                                        <Plus size={14} />
                                        Add Product
                                    </button>
                                </div>

                                <div className="space-y-2">
                                    {lineItems.map((item) => (
                                        <div key={item.id} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] transition-colors group">
                                            <div className="flex items-center gap-3">
                                                <div className="h-8 w-8 rounded-lg bg-brand-500/10 flex items-center justify-center">
                                                    <Package2 size={14} className="text-brand-400" />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-white">{item.product_name}</p>
                                                    <p className="text-[10px] text-white/40">{item.material_code}</p>
                                                </div>
                                            </div>
                                            {editingLineItem === item.id ? (
                                                <div className="flex items-center gap-2">
                                                    <input
                                                        type="number"
                                                        value={editLineItemForm.contractedPrice}
                                                        onChange={(e) => setEditLineItemForm({ ...editLineItemForm, contractedPrice: e.target.value })}
                                                        className="w-20 px-2 py-1 rounded-lg bg-white/10 border border-white/20 text-sm text-white"
                                                        placeholder="Price"
                                                    />
                                                    <input
                                                        type="number"
                                                        value={editLineItemForm.minOrderQty}
                                                        onChange={(e) => setEditLineItemForm({ ...editLineItemForm, minOrderQty: e.target.value })}
                                                        className="w-14 px-2 py-1 rounded-lg bg-white/10 border border-white/20 text-sm text-white"
                                                        placeholder="Min"
                                                    />
                                                    <input
                                                        type="number"
                                                        value={editLineItemForm.leadTimeDays}
                                                        onChange={(e) => setEditLineItemForm({ ...editLineItemForm, leadTimeDays: e.target.value })}
                                                        className="w-14 px-2 py-1 rounded-lg bg-white/10 border border-white/20 text-sm text-white"
                                                        placeholder="Days"
                                                    />
                                                    <button
                                                        onClick={() => handleSaveLineItem(item.id)}
                                                        className="p-1.5 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30"
                                                    >
                                                        <Save size={14} />
                                                    </button>
                                                    <button
                                                        onClick={() => setEditingLineItem(null)}
                                                        className="p-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30"
                                                    >
                                                        <X size={14} />
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-3">
                                                    <div className="text-right">
                                                        <p className="text-sm font-bold text-green-400">₹{Number(item.contracted_price).toLocaleString()}</p>
                                                        <p className="text-[10px] text-white/40">Min: {item.min_order_qty} • {item.lead_time_days}d lead</p>
                                                    </div>
                                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <button
                                                            onClick={() => handleEditLineItem(item)}
                                                            className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-white"
                                                        >
                                                            <Pencil size={12} />
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteLineItem(item.id)}
                                                            className="p-1.5 rounded-lg hover:bg-red-500/20 text-white/40 hover:text-red-400"
                                                        >
                                                            <Trash2 size={12} />
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ))}

                                    {lineItems.length === 0 && (
                                        <div className="text-center py-8 text-white/30 text-sm">
                                            No products added yet
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="glass-panel rounded-2xl p-12 text-center">
                            <FileText size={48} className="mx-auto mb-4 text-white/10" />
                            <p className="text-white/40">Select a contract to view details</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Create Contract Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="glass-panel w-full max-w-md rounded-3xl p-6">
                        <h3 className="text-lg font-bold text-white mb-6">Create New Contract</h3>

                        <div className="space-y-4">
                            <div>
                                <label className="text-xs text-white/40 uppercase tracking-wider">Vendor</label>
                                <select
                                    value={formData.vendorId}
                                    onChange={(e) => setFormData({ ...formData, vendorId: e.target.value })}
                                    className="w-full mt-1 rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white"
                                >
                                    <option value="">Select vendor...</option>
                                    {vendors.map((v) => (
                                        <option key={v.id} value={v.id}>{v.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs text-white/40 uppercase tracking-wider">Start Date</label>
                                    <input
                                        type="date"
                                        value={formData.startDate}
                                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                                        className="w-full mt-1 rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs text-white/40 uppercase tracking-wider">End Date</label>
                                    <input
                                        type="date"
                                        value={formData.endDate}
                                        onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                                        className="w-full mt-1 rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-xs text-white/40 uppercase tracking-wider">Total Value Cap (₹)</label>
                                <input
                                    type="number"
                                    value={formData.totalValueCap}
                                    onChange={(e) => setFormData({ ...formData, totalValueCap: e.target.value })}
                                    placeholder="e.g., 500000"
                                    className="w-full mt-1 rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white"
                                />
                            </div>

                            <div>
                                <label className="text-xs text-white/40 uppercase tracking-wider">Payment Terms</label>
                                <select
                                    value={formData.paymentTerms}
                                    onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                                    className="w-full mt-1 rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white"
                                >
                                    <option value="NET30">NET 30</option>
                                    <option value="NET45">NET 45</option>
                                    <option value="NET60">NET 60</option>
                                    <option value="IMMEDIATE">Immediate</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => setShowCreateModal(false)}
                                className="flex-1 py-3 rounded-xl border border-white/10 text-white/60 font-bold hover:bg-white/5"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCreateContract}
                                className="flex-1 py-3 rounded-xl bg-brand-500 text-white font-bold hover:bg-brand-600"
                            >
                                Create Contract
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add Products Modal - Multi-Select */}
            {showAddProductModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="glass-panel w-full max-w-3xl rounded-3xl p-6 max-h-[80vh] flex flex-col">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-bold text-white">Add Products to Contract</h3>
                            <span className="text-xs text-brand-400 bg-brand-500/10 px-2 py-1 rounded-lg">
                                {Object.keys(selectedProducts).length} selected
                            </span>
                        </div>

                        <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
                            <div>
                                <label className="text-xs text-white/40 uppercase tracking-wider">Search Products</label>
                                <div className="relative mt-1">
                                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                                    <input
                                        type="text"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        placeholder="Search by material code or name..."
                                        className="w-full rounded-xl bg-white/5 border border-white/10 pl-10 pr-4 py-3 text-white"
                                    />
                                </div>
                            </div>

                            {/* Selected products summary */}
                            {Object.keys(selectedProducts).length > 0 && (
                                <div className="bg-brand-500/10 border border-brand-500/20 rounded-xl p-3">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-xs font-bold text-brand-400 uppercase">Selected Products</span>
                                        <button
                                            onClick={() => setSelectedProducts({})}
                                            className="text-[10px] text-red-400 hover:text-red-300"
                                        >
                                            Clear All
                                        </button>
                                    </div>
                                    <div className="space-y-2 max-h-32 overflow-y-auto">
                                        {Object.entries(selectedProducts).map(([productId, data]) => {
                                            const product = products.find(p => p.id === productId);
                                            return (
                                                <div key={productId} className="flex items-center gap-2 bg-white/5 rounded-lg p-2">
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-xs font-medium text-white truncate">{product?.description}</p>
                                                        <p className="text-[10px] text-white/40">{product?.material_code}</p>
                                                    </div>
                                                    <input
                                                        type="number"
                                                        value={data.contractedPrice}
                                                        onChange={(e) => setSelectedProducts({
                                                            ...selectedProducts,
                                                            [productId]: { ...data, contractedPrice: e.target.value }
                                                        })}
                                                        placeholder="Price"
                                                        className="w-20 px-2 py-1 rounded-lg bg-white/10 border border-white/20 text-xs text-white text-right"
                                                    />
                                                    <input
                                                        type="number"
                                                        value={data.minOrderQty}
                                                        onChange={(e) => setSelectedProducts({
                                                            ...selectedProducts,
                                                            [productId]: { ...data, minOrderQty: e.target.value }
                                                        })}
                                                        placeholder="Min"
                                                        className="w-14 px-2 py-1 rounded-lg bg-white/10 border border-white/20 text-xs text-white text-right"
                                                    />
                                                    <button
                                                        onClick={() => {
                                                            const newSelected = { ...selectedProducts };
                                                            delete newSelected[productId];
                                                            setSelectedProducts(newSelected);
                                                        }}
                                                        className="p-1 text-red-400 hover:text-red-300"
                                                    >
                                                        <X size={14} />
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Product list with checkboxes */}
                            <div className="flex-1 overflow-y-auto space-y-1 min-h-0">
                                <div className="text-[10px] text-white/30 uppercase tracking-wider mb-2 flex items-center gap-2">
                                    <span className="w-6"></span>
                                    <span className="flex-1">Product</span>
                                    <span className="w-20 text-right">Base Price</span>
                                </div>
                                {filteredProducts.slice(0, 20).map((p) => {
                                    const isSelected = !!selectedProducts[p.id];
                                    return (
                                        <div
                                            key={p.id}
                                            onClick={() => {
                                                if (isSelected) {
                                                    const newSelected = { ...selectedProducts };
                                                    delete newSelected[p.id];
                                                    setSelectedProducts(newSelected);
                                                } else {
                                                    setSelectedProducts({
                                                        ...selectedProducts,
                                                        [p.id]: {
                                                            contractedPrice: p.base_price?.toString() || "",
                                                            minOrderQty: "1",
                                                            leadTimeDays: "7"
                                                        }
                                                    });
                                                }
                                            }}
                                            className={cn(
                                                "flex items-center gap-2 p-3 rounded-xl cursor-pointer transition-all",
                                                isSelected
                                                    ? "bg-brand-500/20 border border-brand-500/50"
                                                    : "bg-white/5 hover:bg-white/10"
                                            )}
                                        >
                                            <div className={cn(
                                                "w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors",
                                                isSelected
                                                    ? "bg-brand-500 border-brand-500"
                                                    : "border-white/20"
                                            )}>
                                                {isSelected && <CheckCircle2 size={12} className="text-white" />}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium text-white truncate">{p.description}</p>
                                                <p className="text-[10px] text-white/40">{p.material_code}</p>
                                            </div>
                                            <span className="text-sm text-white/60 font-mono">₹{p.base_price}</span>
                                        </div>
                                    );
                                })}
                                {filteredProducts.length === 0 && (
                                    <div className="text-center py-8 text-white/30 text-sm">
                                        No products found
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6 pt-4 border-t border-white/10">
                            <button
                                onClick={() => {
                                    setShowAddProductModal(false);
                                    setSelectedProducts({});
                                    setSearchTerm("");
                                }}
                                className="flex-1 py-3 rounded-xl border border-white/10 text-white/60 font-bold hover:bg-white/5"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleAddLineItems}
                                disabled={Object.keys(selectedProducts).length === 0}
                                className="flex-1 py-3 rounded-xl bg-brand-500 text-white font-bold hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Add {Object.keys(selectedProducts).length} Product{Object.keys(selectedProducts).length !== 1 ? 's' : ''}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Contract Value Modal */}
            {showEditContractModal && selectedContract && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="glass-panel w-full max-w-md rounded-3xl p-6">
                        <h3 className="text-lg font-bold text-white mb-6">Edit Contract Value</h3>

                        <div className="space-y-4">
                            <div>
                                <label className="text-xs text-white/40 uppercase tracking-wider">Contract</label>
                                <p className="text-sm text-white mt-1">{selectedContract.contract_number} - {selectedContract.vendor_name}</p>
                            </div>

                            <div>
                                <label className="text-xs text-white/40 uppercase tracking-wider">Total Value Cap (₹)</label>
                                <input
                                    type="number"
                                    value={editContractForm.totalValueCap}
                                    onChange={(e) => setEditContractForm({ ...editContractForm, totalValueCap: e.target.value })}
                                    placeholder="e.g., 500000"
                                    className="w-full mt-1 rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white"
                                />
                            </div>

                            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
                                <p className="text-xs text-amber-400">
                                    <strong>Current Utilized:</strong> ₹{Number(selectedContract.utilized_value).toLocaleString()}
                                </p>
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => setShowEditContractModal(false)}
                                className="flex-1 py-3 rounded-xl border border-white/10 text-white/60 font-bold hover:bg-white/5"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSaveContractEdit}
                                className="flex-1 py-3 rounded-xl bg-brand-500 text-white font-bold hover:bg-brand-600"
                            >
                                Save Changes
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

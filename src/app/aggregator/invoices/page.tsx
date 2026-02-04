"use client";

import React, { useState, useEffect } from "react";
import {
    FileText,
    Truck,
    Package,
    Search,
    CheckCircle2,
    Clock,
    Send,
    X,
    Building2,
    MapPin,
    Calendar,
    DollarSign
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { query } from "@/lib/db";

interface CustomerInvoice {
    id: string;
    invoice_number: string;
    customer_name: string;
    entity_name: string;
    product_name: string;
    material_code: string;
    quantity: number;
    unit_price: number;
    total_amount: number;
    status: string;
    tracking_number: string;
    carrier_name: string;
    created_at: string;
    shipped_at: string;
}

const statusColors: Record<string, string> = {
    'DRAFT': 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    'READY_TO_SHIP': 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    'SHIPPED': 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    'DELIVERED': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
};

export default function CustomerInvoicesPage() {
    const [invoices, setInvoices] = useState<CustomerInvoice[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("ALL");
    const [selectedInvoice, setSelectedInvoice] = useState<CustomerInvoice | null>(null);
    const [showShipModal, setShowShipModal] = useState(false);
    const [trackingNumber, setTrackingNumber] = useState("");
    const [carrierName, setCarrierName] = useState("BlueDart");
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        fetchInvoices();
    }, [statusFilter]);

    const fetchInvoices = async () => {
        setIsLoading(true);
        try {
            const statusClause = statusFilter !== 'ALL' ? `AND ci.status = '${statusFilter}'` : '';

            const res = await query<CustomerInvoice>(`
                SELECT 
                    ci.id, ci.invoice_number, ci.quantity, ci.unit_price, ci.total_amount,
                    ci.status, ci.tracking_number, ci.carrier_name, ci.created_at, ci.shipped_at,
                    o.name as customer_name,
                    e.name as entity_name,
                    p.description as product_name, p.material_code
                FROM customer_invoices ci
                LEFT JOIN organizations o ON ci.customer_org_id = o.id
                LEFT JOIN entities e ON ci.customer_entity_id = e.id
                LEFT JOIN products p ON ci.product_id = p.id
                WHERE 1=1 ${statusClause}
                ORDER BY ci.created_at DESC
            `);

            if (res.success && res.data) {
                setInvoices(res.data);
            }
        } catch (err) {
            console.error("Error fetching invoices:", err);
        }
        setIsLoading(false);
    };

    const filteredInvoices = invoices.filter(inv =>
        inv.invoice_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inv.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inv.product_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const stats = {
        ready: invoices.filter(i => i.status === 'READY_TO_SHIP').length,
        shipped: invoices.filter(i => i.status === 'SHIPPED').length,
        delivered: invoices.filter(i => i.status === 'DELIVERED').length,
        totalValue: invoices.reduce((sum, i) => sum + (i.total_amount || 0), 0)
    };

    const openShipModal = (invoice: CustomerInvoice) => {
        setSelectedInvoice(invoice);
        setTrackingNumber("");
        setCarrierName("BlueDart");
        setShowShipModal(true);
    };

    const handleShip = async () => {
        if (!selectedInvoice || !trackingNumber) {
            alert("Please enter tracking number");
            return;
        }

        setIsSubmitting(true);

        try {
            await query(`
                UPDATE customer_invoices
                SET status = 'SHIPPED',
                    tracking_number = '${trackingNumber}',
                    carrier_name = '${carrierName}',
                    shipped_at = NOW()
                WHERE id = '${selectedInvoice.id}'
            `);

            setShowShipModal(false);
            setSelectedInvoice(null);
            fetchInvoices();
        } catch (err) {
            console.error("Error shipping:", err);
            alert("Failed to update shipment. Please try again.");
        }

        setIsSubmitting(false);
    };

    const handleDelivered = async (invoiceId: string) => {
        if (!confirm("Mark this invoice as delivered?")) return;

        await query(`
            UPDATE customer_invoices
            SET status = 'DELIVERED'
            WHERE id = '${invoiceId}'
        `);
        fetchInvoices();
    };

    return (
        <div className="space-y-8 pb-20">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-3xl bg-blue-500/10 text-blue-400">
                        <FileText size={24} />
                    </div>
                    <div>
                        <h1 className="font-heading text-3xl font-bold tracking-tight text-white">Customer Invoices</h1>
                        <p className="text-sm text-white/40">Invoices ready for shipment to customers</p>
                    </div>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-4 gap-4">
                {[
                    { label: 'Ready to Ship', value: stats.ready, icon: Package, color: 'blue' },
                    { label: 'In Transit', value: stats.shipped, icon: Truck, color: 'purple' },
                    { label: 'Delivered', value: stats.delivered, icon: CheckCircle2, color: 'emerald' },
                    { label: 'Total Value', value: `₹${stats.totalValue.toLocaleString()}`, icon: DollarSign, color: 'cyan' },
                ].map((stat, i) => (
                    <motion.div
                        key={stat.label}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="glass-panel p-5"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase tracking-widest text-white/30">{stat.label}</span>
                            <stat.icon size={16} className={`text-${stat.color}-400`} />
                        </div>
                        <div className="mt-2 text-2xl font-bold text-white">{stat.value}</div>
                    </motion.div>
                ))}
            </div>

            {/* Filters */}
            <div className="flex items-center gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                    <input
                        type="text"
                        placeholder="Search invoices..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full rounded-xl bg-white/5 border border-white/10 pl-11 pr-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-blue-500/50 outline-none"
                    />
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-white/5 p-1">
                    {['ALL', 'READY_TO_SHIP', 'SHIPPED', 'DELIVERED'].map(status => (
                        <button
                            key={status}
                            onClick={() => setStatusFilter(status)}
                            className={cn(
                                "rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-widest transition-colors",
                                statusFilter === status
                                    ? "bg-white/10 text-white"
                                    : "text-white/40 hover:text-white/60"
                            )}
                        >
                            {status.replace('_', ' ')}
                        </button>
                    ))}
                </div>
            </div>

            {/* Invoices Table */}
            <div className="glass-panel overflow-hidden rounded-[2rem]">
                <div className="border-b border-white/10 bg-white/5 px-6 py-4">
                    <h3 className="font-bold text-white uppercase tracking-wider text-sm">Customer Invoices</h3>
                </div>

                {isLoading ? (
                    <div className="p-12 text-center text-white/40">Loading invoices...</div>
                ) : filteredInvoices.length === 0 ? (
                    <div className="p-12 text-center">
                        <FileText size={32} className="mx-auto text-white/20 mb-3" />
                        <p className="text-white/40">No invoices found</p>
                        <p className="text-xs text-white/20 mt-1">Receive goods in Inbound to generate invoices</p>
                    </div>
                ) : (
                    <div className="divide-y divide-white/5">
                        {filteredInvoices.map((invoice) => (
                            <div key={invoice.id} className="flex items-center justify-between p-5 hover:bg-white/[0.02] transition-colors">
                                <div className="flex items-center gap-5">
                                    <div className={cn(
                                        "flex h-12 w-12 items-center justify-center rounded-2xl",
                                        invoice.status === 'DELIVERED' ? "bg-emerald-500/10" :
                                            invoice.status === 'SHIPPED' ? "bg-purple-500/10" : "bg-blue-500/10"
                                    )}>
                                        {invoice.status === 'DELIVERED' ?
                                            <CheckCircle2 size={20} className="text-emerald-400" /> :
                                            invoice.status === 'SHIPPED' ?
                                                <Truck size={20} className="text-purple-400" /> :
                                                <FileText size={20} className="text-blue-400" />
                                        }
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-3">
                                            <span className="font-bold text-white">{invoice.invoice_number}</span>
                                            <span className={cn(
                                                "rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase",
                                                statusColors[invoice.status] || 'bg-white/10 text-white/60 border-white/20'
                                            )}>
                                                {invoice.status.replace('_', ' ')}
                                            </span>
                                        </div>
                                        <div className="mt-1 flex items-center gap-4 text-xs text-white/40">
                                            <span className="flex items-center gap-1">
                                                <Building2 size={12} />
                                                {invoice.customer_name || 'Unknown'}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <MapPin size={12} />
                                                {invoice.entity_name || 'Unknown'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-8">
                                    <div className="text-right">
                                        <p className="text-sm font-medium text-white">{invoice.product_name}</p>
                                        <p className="text-xs text-white/40">{invoice.material_code} • Qty: {invoice.quantity}</p>
                                    </div>

                                    <div className="text-right min-w-[100px]">
                                        <p className="text-sm font-bold text-emerald-400">₹{(invoice.total_amount || 0).toLocaleString()}</p>
                                        {invoice.tracking_number && (
                                            <p className="text-[10px] text-purple-400">{invoice.carrier_name}: {invoice.tracking_number}</p>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {invoice.status === 'READY_TO_SHIP' && (
                                            <button
                                                onClick={() => openShipModal(invoice)}
                                                className="flex items-center gap-2 rounded-xl bg-purple-500 px-4 py-2 text-xs font-bold text-white hover:bg-purple-600 transition-colors"
                                            >
                                                <Send size={14} />
                                                Ship
                                            </button>
                                        )}
                                        {invoice.status === 'SHIPPED' && (
                                            <button
                                                onClick={() => handleDelivered(invoice.id)}
                                                className="flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-600 transition-colors"
                                            >
                                                <CheckCircle2 size={14} />
                                                Delivered
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Ship Modal */}
            {showShipModal && selectedInvoice && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="glass-panel w-full max-w-md rounded-3xl p-6">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/10">
                                    <Truck size={24} className="text-purple-400" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-white">Ship to Customer</h3>
                                    <p className="text-sm text-white/40">{selectedInvoice.invoice_number}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowShipModal(false)}
                                className="p-2 rounded-xl hover:bg-white/10 text-white/40 hover:text-white"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div className="bg-white/5 rounded-xl p-4">
                                <div className="flex justify-between mb-2">
                                    <span className="text-xs text-white/40">Customer</span>
                                    <span className="text-sm text-white">{selectedInvoice.customer_name}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-xs text-white/40">Delivery Site</span>
                                    <span className="text-sm text-white">{selectedInvoice.entity_name}</span>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-white/40 mb-2">
                                    Carrier
                                </label>
                                <select
                                    value={carrierName}
                                    onChange={(e) => setCarrierName(e.target.value)}
                                    className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white focus:border-purple-500/50 outline-none"
                                >
                                    <option value="BlueDart">BlueDart</option>
                                    <option value="DTDC">DTDC</option>
                                    <option value="Delhivery">Delhivery</option>
                                    <option value="FedEx">FedEx</option>
                                    <option value="Self Transport">Self Transport</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-white/40 mb-2">
                                    Tracking Number / AWB
                                </label>
                                <input
                                    type="text"
                                    value={trackingNumber}
                                    onChange={(e) => setTrackingNumber(e.target.value)}
                                    placeholder="Enter tracking number"
                                    className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white placeholder:text-white/30 focus:border-purple-500/50 outline-none"
                                />
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => setShowShipModal(false)}
                                className="flex-1 py-3 rounded-xl border border-white/10 text-white/60 font-bold hover:bg-white/5"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleShip}
                                disabled={isSubmitting || !trackingNumber}
                                className="flex-1 py-3 rounded-xl bg-purple-500 text-white font-bold hover:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                {isSubmitting ? "Shipping..." : (
                                    <>
                                        <Send size={16} />
                                        Ship Now
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

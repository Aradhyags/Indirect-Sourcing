"use client";

import React, { useState, useEffect } from "react";
import {
    PackageCheck,
    Truck,
    Package,
    Search,
    CheckCircle2,
    Clock,
    AlertCircle,
    X,
    FileText,
    Calendar,
    Building2,
    ClipboardCheck
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { query } from "@/lib/db";

interface InboundShipment {
    id: string;
    po_number: string;
    vendor_name: string;
    product_name: string;
    material_code: string;
    ordered_quantity: number;
    tracking_number: string;
    carrier_name: string;
    ship_date: string;
    expected_arrival: string;
    status: string;
}

const statusColors: Record<string, string> = {
    'SHIPPED': 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    'RECEIVED': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
};

export default function InboundPage() {
    const [shipments, setShipments] = useState<InboundShipment[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedShipment, setSelectedShipment] = useState<InboundShipment | null>(null);
    const [showReceiveModal, setShowReceiveModal] = useState(false);
    const [receivedQty, setReceivedQty] = useState<number>(0);
    const [notes, setNotes] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        fetchShipments();
    }, []);

    const fetchShipments = async () => {
        setIsLoading(true);
        try {
            // Fetch orders shipped by vendors, pending receipt
            const res = await query<InboundShipment>(`
                SELECT 
                    po.id, po.po_number, po.ordered_quantity, po.status,
                    po.tracking_number, po.carrier_name, po.ship_date, po.expected_arrival,
                    s.name as vendor_name,
                    p.description as product_name, p.material_code
                FROM purchase_orders po
                LEFT JOIN suppliers s ON po.supplier_id = s.id
                LEFT JOIN products p ON po.product_id = p.id
                WHERE po.status IN ('SHIPPED', 'RECEIVED')
                ORDER BY po.ship_date DESC
            `);

            if (res.success && res.data) {
                setShipments(res.data);
            }
        } catch (err) {
            console.error("Error fetching shipments:", err);
        }
        setIsLoading(false);
    };

    const filteredShipments = shipments.filter(s =>
        s.po_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.vendor_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.tracking_number?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const pendingCount = shipments.filter(s => s.status === 'SHIPPED').length;
    const receivedCount = shipments.filter(s => s.status === 'RECEIVED').length;

    const openReceiveModal = (shipment: InboundShipment) => {
        setSelectedShipment(shipment);
        setReceivedQty(shipment.ordered_quantity);
        setNotes("");
        setShowReceiveModal(true);
    };

    const handleReceive = async () => {
        if (!selectedShipment) return;

        setIsSubmitting(true);

        try {
            // Generate GRN number
            const year = new Date().getFullYear();
            const seqRes = await query<any>("SELECT nextval('grn_seq') as seq");
            const seq = seqRes.data?.[0]?.seq || Math.floor(Math.random() * 10000);
            const grnNumber = `GRN-${year}-${String(seq).padStart(5, '0')}`;

            // Create GRN record
            await query(`
                INSERT INTO goods_receipts (
                    grn_number, purchase_order_id, supplier_id, product_id,
                    received_quantity, notes, status
                ) 
                SELECT 
                    '${grnNumber}', 
                    '${selectedShipment.id}',
                    po.supplier_id,
                    po.product_id,
                    ${receivedQty},
                    '${notes.replace(/'/g, "''")}',
                    'COMPLETED'
                FROM purchase_orders po
                WHERE po.id = '${selectedShipment.id}'
            `);

            // Update PO status to RECEIVED
            await query(`
                UPDATE purchase_orders 
                SET status = 'RECEIVED'
                WHERE id = '${selectedShipment.id}'
            `);

            // Create customer invoice automatically
            const invSeqRes = await query<any>("SELECT nextval('customer_invoice_seq') as seq");
            const invSeq = invSeqRes.data?.[0]?.seq || Math.floor(Math.random() * 10000);
            const invoiceNumber = `INV-${year}-${String(invSeq).padStart(6, '0')}`;

            await query(`
                INSERT INTO customer_invoices (
                    invoice_number, customer_org_id, customer_entity_id, 
                    product_id, quantity, unit_price, total_amount,
                    source_po_id, status
                )
                SELECT 
                    '${invoiceNumber}',
                    e.org_id,
                    po.requesting_entity_id,
                    po.product_id,
                    ${receivedQty},
                    COALESCE(po.total_value / NULLIF(po.ordered_quantity, 0), 0),
                    po.total_value,
                    po.id,
                    'READY_TO_SHIP'
                FROM purchase_orders po
                LEFT JOIN entities e ON po.requesting_entity_id = e.id
                WHERE po.id = '${selectedShipment.id}'
            `);

            // Update aggregator warehouse inventory stock
            // First get the product_id from the PO
            const poRes = await query<any>(`SELECT product_id FROM purchase_orders WHERE id = '${selectedShipment.id}'`);
            const productId = poRes.data?.[0]?.product_id;

            if (productId) {
                // UPSERT into inventory_stock - insert if not exists, update if exists
                await query(`
                    INSERT INTO inventory_stock (product_id, current_stock, rop_level1, rop_level2)
                    VALUES ('${productId}', ${receivedQty}, 10, 5)
                    ON CONFLICT (product_id) 
                    DO UPDATE SET current_stock = inventory_stock.current_stock + ${receivedQty}
                `);
            }

            setShowReceiveModal(false);
            setSelectedShipment(null);
            fetchShipments();

            alert(`✅ Goods received!\nGRN: ${grnNumber}\nCustomer Invoice: ${invoiceNumber}\n\n📦 Warehouse inventory updated: +${receivedQty} units`);
        } catch (err) {
            console.error("Error receiving goods:", err);
            alert("Failed to receive goods. Please try again.");
        }

        setIsSubmitting(false);
    };

    return (
        <div className="space-y-8 pb-20">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-3xl bg-cyan-500/10 text-cyan-400">
                        <PackageCheck size={24} />
                    </div>
                    <div>
                        <h1 className="font-heading text-3xl font-bold tracking-tight text-white">Inbound Receiving</h1>
                        <p className="text-sm text-white/40">Receive vendor shipments into warehouse</p>
                    </div>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-4 max-w-md">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-panel p-5"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-white/30">Pending Receipt</span>
                        <Clock size={16} className="text-purple-400" />
                    </div>
                    <div className="mt-2 text-3xl font-bold text-white">{pendingCount}</div>
                </motion.div>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="glass-panel p-5"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-white/30">Received Today</span>
                        <CheckCircle2 size={16} className="text-emerald-400" />
                    </div>
                    <div className="mt-2 text-3xl font-bold text-white">{receivedCount}</div>
                </motion.div>
            </div>

            {/* Search */}
            <div className="relative max-w-md">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                <input
                    type="text"
                    placeholder="Search by PO, vendor, or tracking..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full rounded-xl bg-white/5 border border-white/10 pl-11 pr-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-cyan-500/50 outline-none"
                />
            </div>

            {/* Shipments Table */}
            <div className="glass-panel overflow-hidden rounded-[2rem]">
                <div className="border-b border-white/10 bg-white/5 px-6 py-4 flex items-center justify-between">
                    <h3 className="font-bold text-white uppercase tracking-wider text-sm">Incoming Shipments</h3>
                    <span className="text-xs text-white/40">{filteredShipments.length} shipments</span>
                </div>

                {isLoading ? (
                    <div className="p-12 text-center text-white/40">Loading shipments...</div>
                ) : filteredShipments.length === 0 ? (
                    <div className="p-12 text-center">
                        <Truck size={32} className="mx-auto text-white/20 mb-3" />
                        <p className="text-white/40">No incoming shipments</p>
                    </div>
                ) : (
                    <div className="divide-y divide-white/5">
                        {filteredShipments.map((shipment) => (
                            <div key={shipment.id} className="flex items-center justify-between p-5 hover:bg-white/[0.02] transition-colors">
                                <div className="flex items-center gap-5">
                                    <div className={cn(
                                        "flex h-12 w-12 items-center justify-center rounded-2xl",
                                        shipment.status === 'RECEIVED' ? "bg-emerald-500/10" : "bg-purple-500/10"
                                    )}>
                                        {shipment.status === 'RECEIVED' ?
                                            <CheckCircle2 size={20} className="text-emerald-400" /> :
                                            <Package size={20} className="text-purple-400" />
                                        }
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-3">
                                            <span className="font-bold text-white">{shipment.po_number || 'N/A'}</span>
                                            <span className={cn(
                                                "rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase",
                                                statusColors[shipment.status] || 'bg-white/10 text-white/60 border-white/20'
                                            )}>
                                                {shipment.status}
                                            </span>
                                        </div>
                                        <div className="mt-1 flex items-center gap-4 text-xs text-white/40">
                                            <span className="flex items-center gap-1 text-cyan-400">
                                                <Truck size={12} />
                                                {shipment.vendor_name}
                                            </span>
                                            {shipment.tracking_number && (
                                                <span className="text-purple-400">
                                                    {shipment.carrier_name}: {shipment.tracking_number}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-8">
                                    <div className="text-right">
                                        <p className="text-sm font-medium text-white">{shipment.product_name}</p>
                                        <p className="text-xs text-white/40">{shipment.material_code} • Qty: {shipment.ordered_quantity}</p>
                                    </div>

                                    <div className="text-right">
                                        {shipment.expected_arrival && (
                                            <div className="flex items-center gap-1 text-xs text-white/40">
                                                <Calendar size={12} />
                                                ETA: {new Date(shipment.expected_arrival).toLocaleDateString()}
                                            </div>
                                        )}
                                    </div>

                                    {shipment.status === 'SHIPPED' && (
                                        <button
                                            onClick={() => openReceiveModal(shipment)}
                                            className="flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-white hover:bg-cyan-600 transition-colors"
                                        >
                                            <ClipboardCheck size={14} />
                                            Receive
                                        </button>
                                    )}

                                    {shipment.status === 'RECEIVED' && (
                                        <span className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
                                            <CheckCircle2 size={14} />
                                            Received
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Receive Modal */}
            {showReceiveModal && selectedShipment && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="glass-panel w-full max-w-lg rounded-3xl p-6">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10">
                                    <ClipboardCheck size={24} className="text-cyan-400" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-white">Receive Goods</h3>
                                    <p className="text-sm text-white/40">{selectedShipment.po_number}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowReceiveModal(false)}
                                className="p-2 rounded-xl hover:bg-white/10 text-white/40 hover:text-white"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div className="bg-white/5 rounded-xl p-4">
                                <div className="flex justify-between mb-2">
                                    <span className="text-xs text-white/40">Vendor</span>
                                    <span className="text-sm text-cyan-400 font-medium">{selectedShipment.vendor_name}</span>
                                </div>
                                <div className="flex justify-between mb-2">
                                    <span className="text-xs text-white/40">Product</span>
                                    <span className="text-sm text-white">{selectedShipment.product_name}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-xs text-white/40">Expected Qty</span>
                                    <span className="text-sm text-white font-bold">{selectedShipment.ordered_quantity}</span>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-white/40 mb-2">
                                    Received Quantity
                                </label>
                                <input
                                    type="number"
                                    value={receivedQty}
                                    onChange={(e) => setReceivedQty(parseInt(e.target.value) || 0)}
                                    className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white focus:border-cyan-500/50 outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-white/40 mb-2">
                                    Notes (optional)
                                </label>
                                <textarea
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Any discrepancies or notes..."
                                    className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white placeholder:text-white/30 focus:border-cyan-500/50 outline-none resize-none h-20"
                                />
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => setShowReceiveModal(false)}
                                className="flex-1 py-3 rounded-xl border border-white/10 text-white/60 font-bold hover:bg-white/5"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleReceive}
                                disabled={isSubmitting || receivedQty <= 0}
                                className="flex-1 py-3 rounded-xl bg-cyan-500 text-white font-bold hover:bg-cyan-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                {isSubmitting ? (
                                    "Processing..."
                                ) : (
                                    <>
                                        <CheckCircle2 size={16} />
                                        Confirm Receipt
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

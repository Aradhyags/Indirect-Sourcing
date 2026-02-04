"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
    Package,
    Truck,
    Calendar,
    Hash,
    Send,
    CheckCircle2,
    Clock,
    Building2
} from "lucide-react";
import { query } from "@/lib/db";
import { cn } from "@/lib/utils";

interface Order {
    id: string;
    po_number: string;
    product_name: string;
    material_code: string;
    ordered_quantity: number;
    total_value: number;
    status: string;
    entity_name: string;
    acknowledged_at: string;
}

const CARRIERS = [
    "Delhivery",
    "BlueDart",
    "DTDC",
    "FedEx",
    "DHL",
    "Self Delivery",
    "Other"
];

function ASNPageContent() {
    const searchParams = useSearchParams();
    const vendorId = searchParams.get("vendorId");

    const [orders, setOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [showModal, setShowModal] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [asnForm, setAsnForm] = useState({
        carrierName: "",
        trackingNumber: "",
        shipDate: new Date().toISOString().split("T")[0],
        expectedArrival: ""
    });

    useEffect(() => {
        const fetchOrders = async () => {
            if (!vendorId) return;
            setIsLoading(true);

            // Fetch orders that are ACKNOWLEDGED (accepted but not shipped)
            const res = await query<Order>(`
                SELECT 
                    po.id, 
                    po.po_number,
                    p.description as product_name,
                    p.material_code,
                    po.ordered_quantity,
                    po.total_value,
                    po.status,
                    po.acknowledged_at,
                    e.name as entity_name
                FROM purchase_orders po
                LEFT JOIN products p ON po.product_id = p.id
                LEFT JOIN entities e ON po.requesting_entity_id = e.id
                WHERE po.supplier_id = '${vendorId}'
                  AND po.status = 'ACKNOWLEDGED'
                ORDER BY po.acknowledged_at DESC
            `);

            if (res.success) {
                setOrders(res.data || []);
            }
            setIsLoading(false);
        };
        fetchOrders();
    }, [vendorId]);

    const handleOpenASN = (order: Order) => {
        setSelectedOrder(order);
        setAsnForm({
            carrierName: "",
            trackingNumber: "",
            shipDate: new Date().toISOString().split("T")[0],
            expectedArrival: ""
        });
        setShowModal(true);
    };

    const handleSubmitASN = async () => {
        if (!selectedOrder || !asnForm.carrierName || !asnForm.trackingNumber) {
            alert("Please fill carrier and tracking number");
            return;
        }

        setIsSubmitting(true);

        // Update the purchase order with shipment details
        const res = await query(`
            UPDATE purchase_orders 
            SET status = 'SHIPPED',
                vendor_status = 'SHIPPED',
                tracking_number = '${asnForm.trackingNumber}',
                ship_date = '${asnForm.shipDate}'
            WHERE id = '${selectedOrder.id}'
        `);

        if (res.success) {
            // Remove from list
            setOrders(prev => prev.filter(o => o.id !== selectedOrder.id));
            setShowModal(false);
            setSelectedOrder(null);
        } else {
            alert("Failed to submit ASN. Please try again.");
        }

        setIsSubmitting(false);
    };

    if (!vendorId) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="text-center">
                    <Package size={48} className="mx-auto mb-4 text-orange-400/30" />
                    <h2 className="text-xl font-bold text-white mb-2">Vendor Login Required</h2>
                    <p className="text-white/40">Please log in with your vendor credentials</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div>
                <h1 className="font-heading text-3xl font-bold tracking-tight text-white uppercase italic">
                    Submit ASN
                </h1>
                <p className="text-white/40">Advanced Shipping Notice - Share shipment details for accepted orders</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-4 max-w-md">
                <div className="glass-panel p-4 border-l-4 border-orange-500">
                    <Clock size={20} className="text-orange-400 mb-2" />
                    <p className="text-2xl font-bold text-white">{orders.length}</p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/30 mt-1">Pending ASN</p>
                </div>
                <div className="glass-panel p-4 border-l-4 border-green-500">
                    <CheckCircle2 size={20} className="text-green-400 mb-2" />
                    <p className="text-2xl font-bold text-white">0</p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/30 mt-1">Shipped Today</p>
                </div>
            </div>

            {/* Orders List */}
            <div className="glass-panel overflow-hidden rounded-[2rem]">
                <div className="border-b border-white/10 bg-white/5 px-6 py-4">
                    <h3 className="font-bold text-white uppercase tracking-wider text-sm">Orders Awaiting Shipment</h3>
                </div>

                {isLoading ? (
                    <div className="p-8 text-center text-white/40">Loading...</div>
                ) : orders.length === 0 ? (
                    <div className="p-12 text-center">
                        <CheckCircle2 size={48} className="mx-auto mb-4 text-green-400/30" />
                        <p className="text-white/40">All orders have been shipped!</p>
                    </div>
                ) : (
                    <div className="divide-y divide-white/5">
                        {orders.map(order => (
                            <div key={order.id} className="flex items-center justify-between px-6 py-4 hover:bg-white/[0.02] transition-colors">
                                <div className="flex items-center gap-4">
                                    <div className="h-12 w-12 rounded-xl bg-orange-500/10 flex items-center justify-center">
                                        <Package size={20} className="text-orange-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-white">
                                            {order.po_number || `PO-${order.id.substring(0, 8).toUpperCase()}`}
                                        </p>
                                        <p className="text-xs text-white/40">
                                            {order.product_name} • {order.material_code}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-6">
                                    <div className="text-right">
                                        <p className="text-sm font-bold text-white">{order.ordered_quantity} units</p>
                                        <p className="text-xs text-white/40 flex items-center gap-1">
                                            <Building2 size={10} />
                                            {order.entity_name}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => handleOpenASN(order)}
                                        className="flex items-center gap-2 rounded-xl bg-green-500/10 border border-green-500/30 px-4 py-2 text-sm font-bold text-green-400 hover:bg-green-500/20 transition-colors"
                                    >
                                        <Truck size={16} />
                                        Ship Order
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* ASN Modal */}
            {showModal && selectedOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="glass-panel w-full max-w-lg rounded-3xl p-6">
                        <h3 className="text-lg font-bold text-white mb-2">Submit ASN</h3>
                        <p className="text-sm text-white/40 mb-6">
                            {selectedOrder.po_number || `PO-${selectedOrder.id.substring(0, 8).toUpperCase()}`} • {selectedOrder.product_name}
                        </p>

                        <div className="space-y-4">
                            <div>
                                <label className="text-xs text-white/40 uppercase tracking-wider">Carrier</label>
                                <select
                                    value={asnForm.carrierName}
                                    onChange={(e) => setAsnForm({ ...asnForm, carrierName: e.target.value })}
                                    className="w-full mt-1 rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white"
                                >
                                    <option value="">Select carrier...</option>
                                    {CARRIERS.map(c => (
                                        <option key={c} value={c}>{c}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="text-xs text-white/40 uppercase tracking-wider">Tracking Number / AWB</label>
                                <div className="relative mt-1">
                                    <Hash size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                                    <input
                                        type="text"
                                        value={asnForm.trackingNumber}
                                        onChange={(e) => setAsnForm({ ...asnForm, trackingNumber: e.target.value })}
                                        placeholder="e.g., DL123456789IN"
                                        className="w-full rounded-xl bg-white/5 border border-white/10 pl-10 pr-4 py-3 text-white"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs text-white/40 uppercase tracking-wider">Ship Date</label>
                                    <div className="relative mt-1">
                                        <Calendar size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                                        <input
                                            type="date"
                                            value={asnForm.shipDate}
                                            onChange={(e) => setAsnForm({ ...asnForm, shipDate: e.target.value })}
                                            className="w-full rounded-xl bg-white/5 border border-white/10 pl-10 pr-4 py-3 text-white"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="text-xs text-white/40 uppercase tracking-wider">Expected Arrival</label>
                                    <div className="relative mt-1">
                                        <Calendar size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                                        <input
                                            type="date"
                                            value={asnForm.expectedArrival}
                                            onChange={(e) => setAsnForm({ ...asnForm, expectedArrival: e.target.value })}
                                            className="w-full rounded-xl bg-white/5 border border-white/10 pl-10 pr-4 py-3 text-white"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-3">
                                <p className="text-xs text-orange-400">
                                    <strong>Destination:</strong> {selectedOrder.entity_name} • <strong>Qty:</strong> {selectedOrder.ordered_quantity} units
                                </p>
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => setShowModal(false)}
                                className="flex-1 py-3 rounded-xl border border-white/10 text-white/60 font-bold hover:bg-white/5"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSubmitASN}
                                disabled={isSubmitting}
                                className="flex-1 py-3 rounded-xl bg-green-500 text-white font-bold hover:bg-green-600 disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                <Send size={16} />
                                {isSubmitting ? "Submitting..." : "Submit ASN"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function ASNPage() {
    return (
        <Suspense fallback={<div className="text-white/40 text-center py-8">Loading...</div>}>
            <ASNPageContent />
        </Suspense>
    );
}

"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
    ClipboardList,
    CheckCircle2,
    Package,
    Truck,
    Calendar,
    X
} from "lucide-react";
import { query } from "@/lib/db";
import { cn } from "@/lib/utils";

interface VendorOrder {
    id: string;
    po_number: string;
    product_name: string;
    material_code: string;
    ordered_quantity: number;
    total_value: number;
    status: string;
    expected_delivery_date: string;
    entity_name: string;
    requested_delivery_date: string;
}

function VendorOrdersContent() {
    const searchParams = useSearchParams();
    const vendorId = searchParams.get("vendorId");

    const [orders, setOrders] = useState<VendorOrder[]>([]);
    const [activeTab, setActiveTab] = useState<"pending" | "accepted" | "shipped">("pending");
    const [isLoading, setIsLoading] = useState(true);
    const [vendorInfo, setVendorInfo] = useState<{ name: string; contact_email?: string } | null>(null);

    // Accept modal state
    const [showAcceptModal, setShowAcceptModal] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState<VendorOrder | null>(null);
    const [promiseDate, setPromiseDate] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fetch vendor info
    useEffect(() => {
        const fetchVendorInfo = async () => {
            if (!vendorId) return;
            const res = await query<any>(`SELECT name, email FROM suppliers WHERE id = '${vendorId}'`);
            if (res.success && res.data?.[0]) {
                setVendorInfo(res.data[0]);
            }
        };
        fetchVendorInfo();
    }, [vendorId]);

    useEffect(() => {
        const fetchOrders = async () => {
            if (!vendorId) {
                setIsLoading(false);
                return;
            }
            setIsLoading(true);

            let statusFilter = "";
            if (activeTab === "pending") statusFilter = "po.status = 'SENT'";
            else if (activeTab === "accepted") statusFilter = "po.status = 'ACKNOWLEDGED'";
            else statusFilter = "po.status IN ('SHIPPED', 'DELIVERED')";

            // ALWAYS filter by vendorId - vendors only see their own orders
            const res = await query<any>(`
                SELECT 
                    po.id, po.po_number, po.ordered_quantity, po.total_value, 
                    po.status, po.expected_delivery_date, po.requested_delivery_date, po.created_at,
                    p.description as product_name, p.material_code,
                    e.name as entity_name,
                    o.name as org_name
                FROM purchase_orders po
                LEFT JOIN products p ON po.product_id = p.id
                LEFT JOIN entities e ON po.requesting_entity_id = e.id
                LEFT JOIN organizations o ON po.org_id = o.id
                WHERE po.supplier_id = '${vendorId}' AND ${statusFilter}
                ORDER BY po.created_at DESC
            `);

            if (res.success && res.data) {
                setOrders(res.data);
            }
            setIsLoading(false);
        };
        fetchOrders();
    }, [vendorId, activeTab]);

    // If no vendorId, show login prompt
    if (!vendorId) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="text-center">
                    <Package size={48} className="mx-auto mb-4 text-orange-400/30" />
                    <h2 className="text-xl font-bold text-white mb-2">Vendor Login Required</h2>
                    <p className="text-white/40">Please access this portal with your vendor credentials</p>
                </div>
            </div>
        );
    }

    const openAcceptModal = (order: VendorOrder) => {
        setSelectedOrder(order);
        // Default to requested delivery date if available, otherwise 7 days from now
        const defaultDate = order.requested_delivery_date
            ? new Date(order.requested_delivery_date).toISOString().split("T")[0]
            : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
        setPromiseDate(defaultDate);
        setShowAcceptModal(true);
    };

    const handleAcceptWithPromise = async () => {
        if (!selectedOrder || !promiseDate) {
            alert("Please select a promise date");
            return;
        }

        setIsSubmitting(true);

        // Update order with ACKNOWLEDGED status and expected delivery date
        const res = await query(`
            UPDATE purchase_orders 
            SET status = 'ACKNOWLEDGED', 
                vendor_status = 'ACCEPTED',
                acknowledged_at = NOW(),
                expected_delivery_date = '${promiseDate}'
            WHERE id = '${selectedOrder.id}'
        `);

        if (res.success) {
            setOrders(prev => prev.filter(o => o.id !== selectedOrder.id));
            setShowAcceptModal(false);
            setSelectedOrder(null);
        } else {
            alert("Failed to accept order. Please try again.");
        }

        setIsSubmitting(false);
    };

    return (
        <div className="space-y-8">
            {/* Vendor Identity Banner */}
            <div className="bg-gradient-to-r from-orange-500/10 to-transparent border border-orange-500/20 rounded-2xl p-4">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-xs text-orange-400 uppercase tracking-widest font-bold">Your Vendor Portal</p>
                        <h1 className="font-heading text-2xl font-bold tracking-tight text-white mt-1">
                            {vendorInfo?.name || "Loading..."}
                        </h1>
                    </div>
                    <div className="text-right">
                        <p className="text-xs text-white/40">Purchase Orders</p>
                        <p className="text-lg font-bold text-white">{orders.length} {activeTab}</p>
                    </div>
                </div>
            </div>

            <div>
                <h2 className="text-lg font-bold text-white">My Orders</h2>
                <p className="text-white/40 text-sm">Orders assigned to your company from Aradhya Global Services</p>
            </div>

            <div className="flex gap-2">
                {(["pending", "accepted", "shipped"] as const).map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={cn(
                            "px-4 py-2 rounded-xl text-sm font-medium transition-colors capitalize",
                            activeTab === tab
                                ? "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                                : "bg-white/5 text-white/50 hover:bg-white/10"
                        )}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            <div className="glass-panel overflow-hidden rounded-2xl">
                {isLoading ? (
                    <div className="p-8 text-center text-white/40">Loading orders...</div>
                ) : orders.length === 0 ? (
                    <div className="p-8 text-center">
                        <Package size={40} className="mx-auto mb-3 text-white/20" />
                        <p className="text-white/40">No orders in this category</p>
                    </div>
                ) : (
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-white/5 bg-white/5 text-[10px] uppercase tracking-widest text-white/30">
                                <th className="px-6 py-3 font-bold">PO Number</th>
                                <th className="px-6 py-3 font-bold">Product</th>
                                <th className="px-6 py-3 font-bold">Qty</th>
                                <th className="px-6 py-3 font-bold">Ship To</th>
                                <th className="px-6 py-3 font-bold">Value</th>
                                <th className="px-6 py-3 font-bold">
                                    {activeTab === "pending" ? "Requested" : "Promise Date"}
                                </th>
                                <th className="px-6 py-3 font-bold text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {orders.map(order => (
                                <tr key={order.id} className="hover:bg-white/[0.02]">
                                    <td className="px-6 py-4">
                                        <span className="font-bold text-white">{order.po_number || '--'}</span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <p className="text-sm text-white">{order.product_name}</p>
                                        <p className="text-xs text-white/40">{order.material_code}</p>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-white">{order.ordered_quantity}</td>
                                    <td className="px-6 py-4 text-sm text-white/60">{order.entity_name}</td>
                                    <td className="px-6 py-4 text-sm font-bold text-emerald-400">
                                        ₹{(order.total_value || 0).toLocaleString()}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-white/60">
                                        {activeTab === "pending"
                                            ? (order.requested_delivery_date
                                                ? new Date(order.requested_delivery_date).toLocaleDateString()
                                                : '--')
                                            : (order.expected_delivery_date
                                                ? new Date(order.expected_delivery_date).toLocaleDateString()
                                                : '--')
                                        }
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        {activeTab === "pending" && (
                                            <button
                                                onClick={() => openAcceptModal(order)}
                                                className="flex items-center gap-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 text-xs font-bold text-emerald-400 hover:bg-emerald-500/20"
                                            >
                                                <CheckCircle2 size={14} />
                                                Accept
                                            </button>
                                        )}
                                        {activeTab === "accepted" && (
                                            <Link
                                                href={`/vendor/asn?vendorId=${vendorId}`}
                                                className="flex items-center gap-1 rounded-lg bg-blue-500/10 border border-blue-500/30 px-3 py-1.5 text-xs font-bold text-blue-400 hover:bg-blue-500/20"
                                            >
                                                <Truck size={14} />
                                                Ship Order
                                            </Link>
                                        )}
                                        {activeTab === "shipped" && order.expected_delivery_date && (
                                            <span className="text-xs text-white/40">
                                                ETA: {new Date(order.expected_delivery_date).toLocaleDateString()}
                                            </span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Accept Order Modal with Promise Date */}
            {showAcceptModal && selectedOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="glass-panel w-full max-w-md rounded-3xl p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-bold text-white">Accept Order</h3>
                            <button
                                onClick={() => setShowAcceptModal(false)}
                                className="p-1 rounded-lg hover:bg-white/10 text-white/40"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="space-y-4">
                            {/* Order Summary */}
                            <div className="bg-white/5 rounded-xl p-4 space-y-2">
                                <div className="flex justify-between">
                                    <span className="text-xs text-white/40">PO Number</span>
                                    <span className="text-sm font-bold text-white">{selectedOrder.po_number || '--'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-xs text-white/40">Product</span>
                                    <span className="text-sm text-white">{selectedOrder.product_name}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-xs text-white/40">Quantity</span>
                                    <span className="text-sm text-white">{selectedOrder.ordered_quantity}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-xs text-white/40">Ship To</span>
                                    <span className="text-sm text-white">{selectedOrder.entity_name}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-xs text-white/40">Order Value</span>
                                    <span className="text-sm font-bold text-emerald-400">₹{(selectedOrder.total_value || 0).toLocaleString()}</span>
                                </div>
                            </div>

                            {/* Requested Date Info */}
                            {selectedOrder.requested_delivery_date && (
                                <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
                                    <p className="text-xs text-amber-400">
                                        <strong>Customer requested delivery by:</strong> {new Date(selectedOrder.requested_delivery_date).toLocaleDateString()}
                                    </p>
                                </div>
                            )}

                            {/* Promise Date Input */}
                            <div>
                                <label className="text-xs text-white/40 uppercase tracking-wider">
                                    Promise Delivery Date <span className="text-red-400">*</span>
                                </label>
                                <div className="relative mt-1">
                                    <Calendar size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                                    <input
                                        type="date"
                                        value={promiseDate}
                                        onChange={(e) => setPromiseDate(e.target.value)}
                                        min={new Date().toISOString().split("T")[0]}
                                        className="w-full rounded-xl bg-white/5 border border-white/10 pl-10 pr-4 py-3 text-white"
                                    />
                                </div>
                                <p className="text-xs text-white/30 mt-1">
                                    This date will be shared with the customer
                                </p>
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => setShowAcceptModal(false)}
                                className="flex-1 py-3 rounded-xl border border-white/10 text-white/60 font-bold hover:bg-white/5"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleAcceptWithPromise}
                                disabled={isSubmitting || !promiseDate}
                                className="flex-1 py-3 rounded-xl bg-emerald-500 text-white font-bold hover:bg-emerald-600 disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                <CheckCircle2 size={16} />
                                {isSubmitting ? "Accepting..." : "Accept & Confirm"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function VendorOrdersPage() {
    return (
        <Suspense fallback={<div className="text-white/40 text-center py-8">Loading...</div>}>
            <VendorOrdersContent />
        </Suspense>
    );
}

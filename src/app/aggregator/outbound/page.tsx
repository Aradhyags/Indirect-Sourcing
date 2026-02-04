"use client";

import React, { useState, useEffect } from "react";
import {
    Truck,
    Package,
    CheckCircle2,
    Clock,
    Search,
    Filter,
    Building2,
    MapPin,
    Calendar,
    ArrowRight,
    Eye,
    Send,
    AlertCircle,
    X,
    FileText,
    Hash,
    DollarSign
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { query } from "@/lib/db";

interface OutboundOrder {
    id: string;
    po_number: string;
    customer_name: string;
    entity_name: string;
    product_name: string;
    material_code: string;
    quantity: number;
    total_value: number;
    status: string;
    created_at: string;
    expected_delivery_date: string;
    vendor_name: string;
    tracking_number: string;
    carrier_name: string;
    acknowledged_at: string;
    ship_date: string;
}

const statusColors: Record<string, string> = {
    'PENDING': 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    'SENT': 'bg-orange-500/10 text-orange-400 border-orange-500/20',
    'APPROVED': 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    'ACKNOWLEDGED': 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    'ACCEPTED': 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    'PROCESSING': 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    'SHIPPED': 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    'DELIVERED': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    'RECEIVED': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    'CANCELLED': 'bg-red-500/10 text-red-400 border-red-500/20',
};

export default function OutboundPage() {
    const [orders, setOrders] = useState<OutboundOrder[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("ALL");
    const [selectedOrder, setSelectedOrder] = useState<OutboundOrder | null>(null);
    const [stats, setStats] = useState({
        pending: 0,
        processing: 0,
        shipped: 0,
        delivered: 0
    });

    useEffect(() => {
        fetchOrders();
    }, [statusFilter]);

    const fetchOrders = async () => {
        setIsLoading(true);
        try {
            // Fetch outbound orders - these are orders from customers that need to be fulfilled
            const statusClause = statusFilter !== 'ALL' ? `WHERE po.status = '${statusFilter}'` : '';

            const res = await query<OutboundOrder>(`
                SELECT 
                    po.id, po.po_number, po.ordered_quantity as quantity, po.total_value,
                    po.status, po.created_at, po.expected_delivery_date, po.ship_date,
                    po.tracking_number, po.carrier_name, po.acknowledged_at,
                    p.description as product_name, p.material_code,
                    o.name as customer_name,
                    e.name as entity_name,
                    s.name as vendor_name
                FROM purchase_orders po
                LEFT JOIN products p ON po.product_id = p.id
                LEFT JOIN entities e ON po.requesting_entity_id = e.id
                LEFT JOIN organizations o ON e.org_id = o.id
                LEFT JOIN suppliers s ON po.supplier_id = s.id
                ${statusClause}
                ORDER BY po.created_at DESC
                LIMIT 100
            `);

            if (res.success && res.data) {
                setOrders(res.data);

                // Calculate stats - include SENT in pending/processing
                const pending = res.data.filter(o =>
                    o.status === 'PENDING' || o.status === 'APPROVED' || o.status === 'SENT'
                ).length;
                const processing = res.data.filter(o =>
                    o.status === 'PROCESSING' || o.status === 'ACCEPTED'
                ).length;
                const shipped = res.data.filter(o => o.status === 'SHIPPED').length;
                const delivered = res.data.filter(o =>
                    o.status === 'DELIVERED' || o.status === 'RECEIVED'
                ).length;

                setStats({ pending, processing, shipped, delivered });
            }
        } catch (err) {
            console.error("Error fetching outbound orders:", err);
        }
        setIsLoading(false);
    };

    const filteredOrders = orders.filter(order =>
        order.po_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.product_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleShip = async (orderId: string) => {
        if (!confirm("Mark this order as shipped?")) return;

        await query(`UPDATE purchase_orders SET status = 'SHIPPED' WHERE id = '${orderId}'`);
        fetchOrders();
    };

    return (
        <div className="space-y-8 pb-20">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-3xl bg-purple-500/10 text-purple-400">
                        <Truck size={24} />
                    </div>
                    <div>
                        <h1 className="font-heading text-3xl font-bold tracking-tight text-white">Outbound Queue</h1>
                        <p className="text-sm text-white/40">Customer orders ready for fulfillment & shipment</p>
                    </div>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-4 gap-4">
                {[
                    { label: 'Pending', value: stats.pending, icon: Clock, color: 'amber' },
                    { label: 'Processing', value: stats.processing, icon: Package, color: 'blue' },
                    { label: 'Shipped', value: stats.shipped, icon: Truck, color: 'purple' },
                    { label: 'Delivered', value: stats.delivered, icon: CheckCircle2, color: 'emerald' },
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
                        <div className="mt-2 text-3xl font-bold text-white">{stat.value}</div>
                    </motion.div>
                ))}
            </div>

            {/* Filters */}
            <div className="flex items-center gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                    <input
                        type="text"
                        placeholder="Search orders..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full rounded-xl bg-white/5 border border-white/10 pl-11 pr-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-purple-500/50 outline-none"
                        suppressHydrationWarning
                    />
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-white/5 p-1">
                    {['ALL', 'SENT', 'ACKNOWLEDGED', 'SHIPPED', 'DELIVERED'].map(status => (
                        <button
                            key={status}
                            onClick={() => setStatusFilter(status)}
                            className={cn(
                                "rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-widest transition-colors",
                                statusFilter === status
                                    ? "bg-white/10 text-white"
                                    : "text-white/40 hover:text-white/60"
                            )}
                            suppressHydrationWarning
                        >
                            {status}
                        </button>
                    ))}
                </div>
            </div>

            {/* Orders Table */}
            <div className="glass-panel overflow-hidden rounded-[2rem]">
                <div className="border-b border-white/10 bg-white/5 px-6 py-4">
                    <h3 className="font-bold text-white uppercase tracking-wider text-sm">Outbound Orders</h3>
                </div>

                {isLoading ? (
                    <div className="p-12 text-center text-white/40">Loading orders...</div>
                ) : filteredOrders.length === 0 ? (
                    <div className="p-12 text-center">
                        <AlertCircle size={32} className="mx-auto text-white/20 mb-3" />
                        <p className="text-white/40">No outbound orders found</p>
                    </div>
                ) : (
                    <div className="divide-y divide-white/5">
                        {filteredOrders.map((order) => (
                            <div key={order.id} className="flex items-center justify-between p-5 hover:bg-white/[0.02] transition-colors">
                                <div className="flex items-center gap-5">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/10">
                                        <Package size={20} className="text-purple-400" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-3">
                                            <span className="font-bold text-white">{order.po_number || 'N/A'}</span>
                                            <span className={cn(
                                                "rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase",
                                                statusColors[order.status] || 'bg-white/10 text-white/60 border-white/20'
                                            )}>
                                                {order.status}
                                            </span>
                                        </div>
                                        <div className="mt-1 flex items-center gap-4 text-xs text-white/40">
                                            <span className="flex items-center gap-1">
                                                <Building2 size={12} />
                                                {order.customer_name || 'Unknown'}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <MapPin size={12} />
                                                {order.entity_name || 'Unknown'}
                                            </span>
                                            {order.vendor_name && (
                                                <span className="flex items-center gap-1 text-cyan-400">
                                                    <Truck size={12} />
                                                    {order.vendor_name}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-8">
                                    <div className="text-right">
                                        <p className="text-sm font-medium text-white">{order.product_name || 'Unknown Product'}</p>
                                        <p className="text-xs text-white/40">{order.material_code} • Qty: {order.quantity}</p>
                                    </div>

                                    {/* Vendor Promise / Tracking Info */}
                                    <div className="text-right min-w-[140px]">
                                        {order.status === 'SHIPPED' && order.tracking_number ? (
                                            <>
                                                <p className="text-xs font-bold text-purple-400">
                                                    {order.carrier_name || 'Shipped'}: {order.tracking_number}
                                                </p>
                                                <p className="text-[10px] text-white/40">Tracking Active</p>
                                            </>
                                        ) : order.expected_delivery_date ? (
                                            <>
                                                <div className="flex items-center gap-1 text-xs text-white/40 justify-end">
                                                    <Calendar size={12} />
                                                    {new Date(order.expected_delivery_date).toLocaleDateString()}
                                                </div>
                                                <p className="text-[10px] text-white/30">
                                                    {order.status === 'ACKNOWLEDGED' ? 'Vendor Promise' : 'Expected'}
                                                </p>
                                            </>
                                        ) : (
                                            <span className="text-xs text-white/30">No date</span>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {(order.status === 'PENDING' || order.status === 'APPROVED' || order.status === 'ACCEPTED' || order.status === 'SENT') && (
                                            <button
                                                onClick={() => handleShip(order.id)}
                                                className="flex items-center gap-2 rounded-xl bg-purple-500 px-4 py-2 text-xs font-bold text-white hover:bg-purple-600 transition-colors"
                                            >
                                                <Send size={14} />
                                                Ship
                                            </button>
                                        )}
                                        <button
                                            onClick={() => setSelectedOrder(order)}
                                            className="rounded-xl bg-white/5 p-2 text-white/40 hover:bg-white/10 hover:text-white transition-colors"
                                        >
                                            <Eye size={16} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Order Details Modal */}
            {selectedOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="glass-panel w-full max-w-2xl rounded-3xl p-6 max-h-[80vh] overflow-y-auto">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/10">
                                    <FileText size={24} className="text-purple-400" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-white">Order Details</h3>
                                    <p className="text-sm text-white/40">{selectedOrder.po_number || 'N/A'}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setSelectedOrder(null)}
                                className="p-2 rounded-xl hover:bg-white/10 text-white/40 hover:text-white"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Status Badge */}
                        <div className="mb-6">
                            <span className={cn(
                                "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-bold",
                                statusColors[selectedOrder.status] || 'bg-white/10 text-white/60 border-white/20'
                            )}>
                                <CheckCircle2 size={14} />
                                {selectedOrder.status}
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                            {/* Left Column - Order Info */}
                            <div className="space-y-4">
                                <div className="bg-white/5 rounded-xl p-4">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-white/30 mb-3">Product Information</h4>
                                    <div className="space-y-2">
                                        <div className="flex justify-between">
                                            <span className="text-xs text-white/40">Product</span>
                                            <span className="text-sm text-white font-medium">{selectedOrder.product_name}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-xs text-white/40">Material Code</span>
                                            <span className="text-sm text-white font-mono">{selectedOrder.material_code}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-xs text-white/40">Quantity</span>
                                            <span className="text-sm text-white font-bold">{selectedOrder.quantity}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-xs text-white/40">Order Value</span>
                                            <span className="text-sm text-emerald-400 font-bold">
                                                ₹{(selectedOrder.total_value || 0).toLocaleString()}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-white/5 rounded-xl p-4">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-white/30 mb-3">Delivery To</h4>
                                    <div className="space-y-2">
                                        <div className="flex justify-between">
                                            <span className="text-xs text-white/40">Customer</span>
                                            <span className="text-sm text-white">{selectedOrder.customer_name || '--'}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-xs text-white/40">Site</span>
                                            <span className="text-sm text-white">{selectedOrder.entity_name || '--'}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Column - Vendor & Shipment */}
                            <div className="space-y-4">
                                <div className="bg-white/5 rounded-xl p-4">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-white/30 mb-3">Vendor Information</h4>
                                    <div className="space-y-2">
                                        <div className="flex justify-between">
                                            <span className="text-xs text-white/40">Supplier</span>
                                            <span className="text-sm text-cyan-400 font-medium">{selectedOrder.vendor_name || 'Not assigned'}</span>
                                        </div>
                                        {selectedOrder.acknowledged_at && (
                                            <div className="flex justify-between">
                                                <span className="text-xs text-white/40">Accepted On</span>
                                                <span className="text-sm text-white">{new Date(selectedOrder.acknowledged_at).toLocaleDateString()}</span>
                                            </div>
                                        )}
                                        {selectedOrder.expected_delivery_date && (
                                            <div className="flex justify-between">
                                                <span className="text-xs text-white/40">Promise Date</span>
                                                <span className="text-sm text-white">{new Date(selectedOrder.expected_delivery_date).toLocaleDateString()}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {(selectedOrder.status === 'SHIPPED' || selectedOrder.tracking_number) && (
                                    <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4">
                                        <h4 className="text-xs font-bold uppercase tracking-wider text-purple-400 mb-3">Shipment Tracking</h4>
                                        <div className="space-y-2">
                                            {selectedOrder.carrier_name && (
                                                <div className="flex justify-between">
                                                    <span className="text-xs text-white/40">Carrier</span>
                                                    <span className="text-sm text-white font-medium">{selectedOrder.carrier_name}</span>
                                                </div>
                                            )}
                                            {selectedOrder.tracking_number && (
                                                <div className="flex justify-between">
                                                    <span className="text-xs text-white/40">Tracking #</span>
                                                    <span className="text-sm text-purple-400 font-mono">{selectedOrder.tracking_number}</span>
                                                </div>
                                            )}
                                            {selectedOrder.ship_date && (
                                                <div className="flex justify-between">
                                                    <span className="text-xs text-white/40">Ship Date</span>
                                                    <span className="text-sm text-white">{new Date(selectedOrder.ship_date).toLocaleDateString()}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                <div className="bg-white/5 rounded-xl p-4">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-white/30 mb-3">Timeline</h4>
                                    <div className="space-y-2">
                                        <div className="flex justify-between">
                                            <span className="text-xs text-white/40">Order Created</span>
                                            <span className="text-sm text-white">{new Date(selectedOrder.created_at).toLocaleDateString()}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6 pt-4 border-t border-white/10">
                            <button
                                onClick={() => setSelectedOrder(null)}
                                className="flex-1 py-3 rounded-xl border border-white/10 text-white/60 font-bold hover:bg-white/5"
                            >
                                Close
                            </button>
                            {selectedOrder.status === 'SHIPPED' && (
                                <button
                                    onClick={async () => {
                                        await query(`UPDATE purchase_orders SET status = 'DELIVERED' WHERE id = '${selectedOrder.id}'`);
                                        setSelectedOrder(null);
                                        fetchOrders();
                                    }}
                                    className="flex-1 py-3 rounded-xl bg-emerald-500 text-white font-bold hover:bg-emerald-600 flex items-center justify-center gap-2"
                                >
                                    <CheckCircle2 size={16} />
                                    Mark Delivered
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

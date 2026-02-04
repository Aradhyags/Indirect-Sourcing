"use client";

import React, { useEffect, useState } from "react";
import {
    Warehouse,
    Package,
    AlertTriangle,
    TrendingUp,
    Search
} from "lucide-react";
import { query } from "@/lib/db";
import { cn } from "@/lib/utils";

interface WarehouseStock {
    id: string;
    warehouse_name: string;
    product_name: string;
    material_code: string;
    current_stock: number;
    rop_level1: number;
    rop_level2: number;
    category: string;
}

export default function AggregatorWarehousesPage() {
    const [stocks, setStocks] = useState<WarehouseStock[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [filterStatus, setFilterStatus] = useState<"all" | "low" | "critical">("all");

    useEffect(() => {
        const fetchWarehouseStock = async () => {
            setIsLoading(true);

            const res = await query<any>(`
                SELECT 
                    i.id,
                    'AGS Central Warehouse' as warehouse_name,
                    p.description as product_name,
                    p.material_code,
                    i.current_stock,
                    i.rop_level1,
                    i.rop_level2,
                    c.name as category
                FROM inventory_stock i
                JOIN products p ON i.product_id = p.id
                LEFT JOIN categories c ON p.category_id = c.id
                ORDER BY i.current_stock ASC
                LIMIT 100
            `);

            if (res.success && res.data) {
                setStocks(res.data);
            }
            setIsLoading(false);
        };
        fetchWarehouseStock();
    }, []);

    const getStockStatus = (stock: WarehouseStock) => {
        if (stock.current_stock <= stock.rop_level2) return "critical";
        if (stock.current_stock <= stock.rop_level1) return "low";
        return "healthy";
    };

    const filteredStocks = stocks.filter(s => {
        const matchesSearch =
            s.product_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            s.material_code?.toLowerCase().includes(searchTerm.toLowerCase());

        if (filterStatus === "all") return matchesSearch;
        if (filterStatus === "low") return matchesSearch && getStockStatus(s) === "low";
        if (filterStatus === "critical") return matchesSearch && getStockStatus(s) === "critical";
        return matchesSearch;
    });

    const criticalCount = stocks.filter(s => getStockStatus(s) === "critical").length;
    const lowCount = stocks.filter(s => getStockStatus(s) === "low").length;

    return (
        <div className="space-y-8">
            <div>
                <h1 className="font-heading text-3xl font-bold tracking-tight text-white uppercase italic">
                    Warehouse Inventory
                </h1>
                <p className="text-white/40">AGS warehouse stock levels for customer fulfillment</p>
            </div>

            <div className="grid grid-cols-4 gap-4">
                <div className="glass-panel p-4 border-l-4 border-red-500">
                    <AlertTriangle size={20} className="text-red-400 mb-2" />
                    <p className="text-2xl font-bold text-white">{criticalCount}</p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/30 mt-1">Critical Stock</p>
                </div>
                <div className="glass-panel p-4 border-l-4 border-amber-500">
                    <TrendingUp size={20} className="text-amber-400 mb-2" />
                    <p className="text-2xl font-bold text-white">{lowCount}</p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/30 mt-1">Low Stock</p>
                </div>
                <div className="glass-panel p-4 border-l-4 border-emerald-500">
                    <Package size={20} className="text-emerald-400 mb-2" />
                    <p className="text-2xl font-bold text-white">{stocks.length}</p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/30 mt-1">Total SKUs</p>
                </div>
                <div className="glass-panel p-4 border-l-4 border-blue-500">
                    <Warehouse size={20} className="text-blue-400 mb-2" />
                    <p className="text-2xl font-bold text-white">1</p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/30 mt-1">Warehouses</p>
                </div>
            </div>

            <div className="flex items-center gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search by product or material code..."
                        className="w-full rounded-xl bg-white/5 border border-white/10 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-white/30"
                    />
                </div>
                <div className="flex gap-2">
                    {(["all", "low", "critical"] as const).map(status => (
                        <button
                            key={status}
                            onClick={() => setFilterStatus(status)}
                            className={cn(
                                "px-4 py-2 rounded-xl text-xs font-bold uppercase transition-colors",
                                filterStatus === status
                                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                    : "bg-white/5 text-white/50 hover:bg-white/10"
                            )}
                        >
                            {status}
                        </button>
                    ))}
                </div>
            </div>

            <div className="glass-panel overflow-hidden rounded-2xl">
                {isLoading ? (
                    <div className="p-8 text-center text-white/40">Loading warehouse inventory...</div>
                ) : filteredStocks.length === 0 ? (
                    <div className="p-8 text-center">
                        <Package size={40} className="mx-auto mb-3 text-white/20" />
                        <p className="text-white/40">No inventory data found</p>
                    </div>
                ) : (
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-white/5 bg-white/5 text-[10px] uppercase tracking-widest text-white/30">
                                <th className="px-6 py-3 font-bold">Product</th>
                                <th className="px-6 py-3 font-bold">Warehouse</th>
                                <th className="px-6 py-3 font-bold text-right">Stock</th>
                                <th className="px-6 py-3 font-bold text-center">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {filteredStocks.map(stock => {
                                const status = getStockStatus(stock);
                                return (
                                    <tr key={stock.id} className="hover:bg-white/[0.02]">
                                        <td className="px-6 py-4">
                                            <p className="text-sm font-medium text-white">{stock.product_name}</p>
                                            <p className="text-xs text-white/40">{stock.material_code}</p>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-white/60">{stock.warehouse_name}</td>
                                        <td className="px-6 py-4 text-right">
                                            <span className={cn(
                                                "text-sm font-bold",
                                                status === "critical" ? "text-red-400" :
                                                    status === "low" ? "text-amber-400" : "text-emerald-400"
                                            )}>
                                                {stock.current_stock}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className={cn(
                                                "text-[9px] font-bold uppercase px-2 py-1 rounded-full",
                                                status === "critical" ? "bg-red-500/20 text-red-400" :
                                                    status === "low" ? "bg-amber-500/20 text-amber-400" :
                                                        "bg-emerald-500/20 text-emerald-400"
                                            )}>
                                                {status}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}

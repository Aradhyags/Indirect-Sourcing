"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    Warehouse,
    FileText,
    PackageCheck,
    Truck,
    Users,
    ShoppingBag,
    ChevronRight,
    Layers,
    Building2,
    Store,
    Settings,
    Link2,
    ShieldCheck
} from "lucide-react";
import { cn } from "@/lib/utils";

const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', href: '/aggregator' },
    { icon: Building2, label: 'Customers', href: '/aggregator/customers' },
    { icon: Store, label: 'Vendors', href: '/aggregator/vendors' },
    { icon: Link2, label: 'Material Mapping', href: '/aggregator/material-mapping' },
    { icon: FileText, label: 'Contracts', href: '/aggregator/contracts' },
    { icon: PackageCheck, label: 'Replenishment', href: '/aggregator/replenishment' },
    { icon: Warehouse, label: 'Warehouses', href: '/aggregator/warehouses' },
    { icon: PackageCheck, label: 'Inbound Receiving', href: '/aggregator/inbound' },
    { icon: Truck, label: 'Vendor Orders', href: '/aggregator/outbound' },
    { icon: FileText, label: 'Customer Invoices', href: '/aggregator/invoices' },
    { icon: ShoppingBag, label: 'Catalog', href: '/aggregator/catalog' },
    { icon: Users, label: 'Users', href: '/aggregator/users' },
];

export const AggregatorSidebar = () => {
    const pathname = usePathname();

    return (
        <aside className="fixed left-0 top-16 z-40 h-[calc(100vh-64px)] w-64 border-r border-white/10 bg-black/20 backdrop-blur-xl">
            <div className="flex h-full flex-col p-4">
                {/* Portal Badge */}
                <div className="portal-badge mb-4 portal-glow">
                    <div className="flex items-center gap-2">
                        <Layers size={16} className="portal-text" />
                        <span className="text-[10px] font-bold uppercase tracking-widest portal-text">Aggregator Operations</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-white">Aradhya Global Services</p>
                </div>

                {/* Menu Items */}
                <div className="space-y-1">
                    {menuItems.map((item) => {
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    "group flex items-center justify-between rounded-xl px-3 py-2.5 transition-all duration-200",
                                    isActive
                                        ? "portal-active"
                                        : "text-white/50 hover:bg-white/5 hover:text-white"
                                )}
                            >
                                <div className="flex items-center gap-3">
                                    <item.icon size={20} />
                                    <span className="text-sm font-medium">{item.label}</span>
                                </div>
                                {isActive && <ChevronRight size={14} className="portal-text" />}
                            </Link>
                        );
                    })}
                </div>

                {/* Quick Stats */}
                <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-3">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-white/30">Today's Activity</span>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                        <div className="text-center">
                            <p className="text-lg font-bold text-white">--</p>
                            <p className="text-[10px] text-white/40">Pending POs</p>
                        </div>
                        <div className="text-center">
                            <p className="text-lg font-bold text-white">--</p>
                            <p className="text-[10px] text-white/40">To Fulfill</p>
                        </div>
                    </div>
                </div>

                {/* Switch Portal */}
                <div className="mt-auto pt-4 border-t border-white/10 space-y-2">
                    <Link
                        href="/super-admin"
                        className="flex items-center gap-2 rounded-xl bg-brand-500/10 border border-brand-500/20 px-3 py-2 text-xs text-brand-400 hover:bg-brand-500/20 transition-colors"
                    >
                        <ShieldCheck size={14} />
                        <span>Super Admin Console</span>
                    </Link>
                    <Link
                        href="/?orgId="
                        className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-xs text-white/40 hover:bg-white/10 hover:text-white transition-colors"
                    >
                        <span>Switch to Customer Portal</span>
                    </Link>
                    <Link
                        href="/vendor"
                        className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-xs text-white/40 hover:bg-white/10 hover:text-white transition-colors"
                    >
                        <span>Switch to Vendor Portal</span>
                    </Link>
                </div>
            </div>
        </aside>
    );
};


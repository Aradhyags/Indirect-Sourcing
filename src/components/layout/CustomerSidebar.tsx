"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { query } from "@/lib/db";
import {
    LayoutDashboard,
    ShoppingBag,
    Package,
    RefreshCcw,
    BarChart3,
    Settings,
    ChevronRight,
    Building2
} from "lucide-react";
import { cn } from "@/lib/utils";

const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', href: '/' },
    { icon: ShoppingBag, label: 'Shop Catalog', href: '/shop' },
    { icon: Package, label: 'Inventory', href: '/inventory' },
    { icon: RefreshCcw, label: 'Replenishment', href: '/replenishment' },
    { icon: BarChart3, label: 'Analytics', href: '/analytics' },
    { icon: Settings, label: 'Organization', href: '/org-admin' },
];

export const CustomerSidebar = () => {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const orgId = searchParams.get("orgId");

    const [orgName, setOrgName] = useState("Loading...");

    useEffect(() => {
        const fetchOrg = async () => {
            if (orgId) {
                const res = await query<any>(`SELECT name FROM organizations WHERE id = '${orgId}'`);
                if (res.success && res.data?.[0]) {
                    setOrgName(res.data[0].name);
                }
            } else {
                setOrgName("Select Organization");
            }
        };
        fetchOrg();
    }, [orgId]);

    return (
        <aside className="fixed left-0 top-16 z-40 h-[calc(100vh-64px)] w-64 border-r border-white/10 bg-black/20 backdrop-blur-xl">
            <div className="flex h-full flex-col p-4">
                {/* Portal Badge */}
                <div className="portal-badge mb-4 portal-glow">
                    <div className="flex items-center gap-2">
                        <Building2 size={16} className="portal-text" />
                        <span className="text-[10px] font-bold uppercase tracking-widest portal-text">Customer Portal</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-white truncate">{orgName}</p>
                </div>

                {/* Menu Items */}
                <div className="space-y-1">
                    {menuItems.map((item) => {
                        let href = item.href;
                        if (orgId) href += `?orgId=${orgId}`;
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={href}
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

                {/* Switch Portal */}
                <div className="mt-auto pt-4 border-t border-white/10">
                    <Link
                        href="/aggregator"
                        className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-xs text-white/40 hover:bg-white/10 hover:text-white transition-colors"
                    >
                        <span>Switch to Aggregator Portal</span>
                    </Link>
                </div>
            </div>
        </aside>
    );
};


"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { query } from "@/lib/db";
import {
    LayoutDashboard,
    ShoppingBag,
    Package,
    RefreshCcw,
    CreditCard,
    BarChart3,
    ShieldCheck,
    Settings,
    ChevronRight,
    UploadCloud,
    Building2
} from "lucide-react";
import { cn } from "@/lib/utils";

const menuItems = [
    { icon: LayoutDashboard, label: 'Control Tower', href: '/', role: 'ANY' },
    { icon: ShoppingBag, label: 'Shop Catalog', href: '/shop', role: 'TENANT' },
    { icon: Package, label: 'Inventory', href: '/inventory', role: 'TENANT' },
    { icon: RefreshCcw, label: 'Replenishment', href: '/replenishment', role: 'TENANT' },
    { icon: BarChart3, label: 'Analytics', href: '/analytics', role: 'TENANT' },
    { icon: UploadCloud, label: 'Bulk Operations', href: '/bulk', role: 'ORG_ONLY' },
    { icon: Settings, label: 'Admin Console', href: '/admin', role: 'ADMIN' },
];

export const Sidebar = () => {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const orgId = searchParams.get("orgId");
    const userRole = searchParams.get("role");
    const isSuperAdmin = userRole === 'SUPER_ADMIN';

    const [orgName, setOrgName] = useState("Platform Overview");

    useEffect(() => {
        const fetchOrg = async () => {
            if (orgId) {
                const res = await query<any>(`SELECT name FROM organizations WHERE id = '${orgId}'`);
                if (res.success && res.data?.[0]) {
                    setOrgName(res.data[0].name);
                }
            } else if (isSuperAdmin) {
                setOrgName("Global Network Hub");
            } else {
                setOrgName("Platform Overview");
            }
        };
        fetchOrg();
    }, [orgId]);

    return (
        <aside
            suppressHydrationWarning
            className="fixed left-0 top-16 z-40 h-[calc(100vh-64px)] w-64 border-r border-white/10 bg-black/20 backdrop-blur-xl"
        >
            <div className="flex h-full flex-col p-4">
                {/* Portal Badge */}
                <div className="portal-badge mb-4 portal-glow">
                    <div className="flex items-center gap-2">
                        <Building2 size={16} className="portal-text" />
                        <span className="text-[10px] font-bold uppercase tracking-widest portal-text">Customer Portal</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-white truncate">{orgName}</p>
                </div>

                <div className="space-y-1">
                    {menuItems.filter(item => {
                        if (item.role === 'ANY') return true;
                        if (item.role === 'SUPER' && isSuperAdmin) return true;
                        if (item.role === 'TENANT' && (orgId || isSuperAdmin)) return true;
                        if (item.role === 'ORG_ONLY' && orgId && !isSuperAdmin) return true;
                        if (item.role === 'ADMIN' && (orgId || isSuperAdmin)) return true;
                        return false;
                    }).map((item) => {
                        let href = item.href;
                        if (orgId) {
                            href += `?orgId=${orgId}`;
                            if (isSuperAdmin) href += `&role=SUPER_ADMIN`;
                        } else if (isSuperAdmin) {
                            href += `?role=SUPER_ADMIN`;
                        }
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={isActive ? "#" : href}
                                className={cn(
                                    "group flex items-center justify-between rounded-xl px-3 py-2.5 transition-all duration-200",
                                    isActive
                                        ? "portal-active shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)]"
                                        : "text-white/50 hover:bg-white/5 hover:text-white"
                                )}
                            >
                                <div className="flex items-center gap-3">
                                    <item.icon size={20} className={cn(isActive ? "portal-text" : "group-hover:text-white")} />
                                    <span className="text-sm font-medium">{item.label}</span>
                                </div>
                                {isActive && <ChevronRight size={14} className="portal-text" />}
                            </Link>
                        );
                    })}
                </div>

                {/* Switch Portal */}
                <div className="mt-auto pt-4 border-t border-white/10 space-y-2">
                    <Link
                        href="/aggregator"
                        className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-xs text-white/40 hover:bg-white/10 hover:text-white transition-colors"
                    >
                        <span>Switch to Aggregator Portal</span>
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


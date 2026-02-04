"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { query } from "@/lib/db";
import {
    LayoutDashboard,
    ClipboardList,
    PackageCheck,
    FileText,
    Building2,
    ChevronRight,
    Store
} from "lucide-react";
import { cn } from "@/lib/utils";

const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', href: '/vendor' },
    { icon: ClipboardList, label: 'Orders', href: '/vendor/orders' },
    { icon: PackageCheck, label: 'Send ASN', href: '/vendor/asn' },
    { icon: FileText, label: 'My Contracts', href: '/vendor/contracts' },
    { icon: Building2, label: 'Company Profile', href: '/vendor/profile' },
];

export const VendorSidebar = () => {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const vendorId = searchParams.get("vendorId");

    const [vendorName, setVendorName] = useState("Loading...");

    useEffect(() => {
        const fetchVendor = async () => {
            if (vendorId) {
                const res = await query<any>(`SELECT name FROM suppliers WHERE id = '${vendorId}'`);
                if (res.success && res.data?.[0]) {
                    setVendorName(res.data[0].name);
                }
            } else {
                setVendorName("Vendor Portal");
            }
        };
        fetchVendor();
    }, [vendorId]);

    return (
        <aside className="fixed left-0 top-16 z-40 h-[calc(100vh-64px)] w-64 border-r border-white/10 bg-black/20 backdrop-blur-xl">
            <div className="flex h-full flex-col p-4">
                {/* Portal Badge */}
                <div className="portal-badge mb-4 portal-glow">
                    <div className="flex items-center gap-2">
                        <Store size={16} className="portal-text" />
                        <span className="text-[10px] font-bold uppercase tracking-widest portal-text">Vendor Portal</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-white truncate">{vendorName}</p>
                </div>

                {/* Menu Items */}
                <div className="space-y-1">
                    {menuItems.map((item) => {
                        let href = item.href;
                        if (vendorId) href += `?vendorId=${vendorId}`;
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

                {/* Pending Orders Badge */}
                <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-3">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-white/30">Pending Actions</span>
                    <div className="mt-2 flex items-center justify-between">
                        <span className="text-sm text-white/60">Orders to Accept</span>
                        <span className="rounded-full px-2 py-0.5 text-xs font-bold portal-active">--</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between">
                        <span className="text-sm text-white/60">ASN to Submit</span>
                        <span className="rounded-full px-2 py-0.5 text-xs font-bold portal-active">--</span>
                    </div>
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


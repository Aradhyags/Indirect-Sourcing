"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Bell, HelpCircle, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { query } from "@/lib/db";

export const Navbar = () => {
    const searchParams = useSearchParams();
    const orgId = searchParams.get("orgId");
    const userId = searchParams.get("userId");
    const userRole = searchParams.get("role");
    const [userContext, setUserContext] = useState({
        name: "Loading...",
        role: ""
    });

    useEffect(() => {
        const fetchUser = async () => {
            // Check if user is super admin - preserve this across org browsing
            // Super admin can be detected by:
            // 1. Explicit role param
            // 2. Coming from super-admin page (stored in sessionStorage)
            const isSuperAdmin = userRole === 'SUPER_ADMIN' ||
                (typeof window !== 'undefined' && sessionStorage.getItem('isSuperAdmin') === 'true');

            // Store super admin status when detected
            if (userRole === 'SUPER_ADMIN' && typeof window !== 'undefined') {
                sessionStorage.setItem('isSuperAdmin', 'true');
            }

            // Super Admin mode - always show super admin identity
            if (isSuperAdmin) {
                setUserContext({ name: "System Administrator", role: "Super Admin" });
                return;
            }

            // No org context and not super admin
            if (!orgId) {
                setUserContext({ name: "Guest", role: "" });
                return;
            }

            // Try to fetch user from database for regular org users
            try {
                let sql: string;
                if (userId) {
                    // Fetch specific user by ID
                    sql = `SELECT full_name, role FROM users WHERE id = '${userId}' LIMIT 1`;
                } else {
                    // Fetch first org admin for this org
                    sql = `SELECT full_name, role FROM users WHERE org_id = '${orgId}' ORDER BY role ASC LIMIT 1`;
                }

                const res = await query<{ full_name: string; role: string }>(sql);
                if (res.success && res.data && res.data.length > 0) {
                    const user = res.data[0];
                    const displayRole = user.role === 'ORG_ADMIN' ? 'Org Admin'
                        : user.role === 'PLANT_USER' ? 'Plant User'
                            : user.role;
                    setUserContext({ name: user.full_name, role: displayRole });
                } else {
                    // Fallback if no users found
                    setUserContext({ name: "Org User", role: "Org Admin" });
                }
            } catch (error) {
                console.error("Error fetching user:", error);
                setUserContext({ name: "User", role: "" });
            }
        };

        fetchUser();
    }, [orgId, userId, userRole]);

    return (
        <nav
            suppressHydrationWarning
            className="sticky top-0 z-50 flex h-16 w-full items-center justify-between border-b border-white/10 bg-black/40 px-6 backdrop-blur-xl"
        >
            <Link href="/" className="flex items-center gap-4 group">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500 font-bold text-white shadow-lg shadow-brand-500/20 group-hover:scale-105 transition-transform">
                    SP
                </div>
                <div className="flex flex-col">
                    <span className="text-sm font-semibold tracking-tight text-white">Sourcing Portal</span>
                    <span className="text-[10px] uppercase tracking-widest text-white/50">Enterprise Edition</span>
                </div>
            </Link>

            <div className="flex items-center gap-3">
                <button suppressHydrationWarning className="flex h-9 w-9 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/5 hover:text-white">
                    <HelpCircle size={18} />
                </button>
                <button suppressHydrationWarning className="relative flex h-9 w-9 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/5 hover:text-white">
                    <Bell size={18} />
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
                </button>

                <div className="mx-2 h-6 w-px bg-white/10" />

                <div className="flex items-center gap-4">
                    <div className="flex flex-col items-end leading-none">
                        <span className="text-[11px] font-bold text-white uppercase tracking-tight">{userContext.name}</span>
                        <span className="text-[10px] text-white/40 font-medium">{userContext.role}</span>
                    </div>
                    <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-brand-400 to-brand-600 shadow-lg shadow-brand-500/20" />
                    <Link
                        href="/login"
                        title="Logout"
                        className="flex h-9 w-9 items-center justify-center rounded-xl text-white/20 hover:text-red-400 hover:bg-red-400/10 transition-all"
                    >
                        <LogOut size={18} />
                    </Link>
                </div>
            </div>
        </nav>
    );
};

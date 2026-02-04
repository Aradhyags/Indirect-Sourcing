"use client";

import React, { Suspense } from "react";
import dynamic from "next/dynamic";
import { Search, ShoppingCart, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

const Navbar = dynamic(() => import("./Navbar").then(m => m.Navbar), {
    ssr: false,
    loading: () => <div className="h-16 bg-background" />
});
const Sidebar = dynamic(() => import("./Sidebar").then(m => m.Sidebar), {
    ssr: false,
    loading: () => <div className="w-64 bg-background" />
});

export const Shell = ({ children, suppressHydrationWarning }: { children: React.ReactNode, suppressHydrationWarning?: boolean }) => {
    return (
        <div className="theme-customer min-h-screen bg-background text-foreground" suppressHydrationWarning={suppressHydrationWarning}>
            <Suspense fallback={<div className="h-16 bg-background" />}>
                <Navbar />
            </Suspense>
            <Suspense fallback={<div className="w-64 bg-background" />}>
                <Sidebar />
            </Suspense>

            <main className="pl-64 pt-16">
                {/* Amazon-like Search Header */}
                <div className="sticky top-16 z-30 flex h-20 w-full items-center gap-4 border-b border-white/5 bg-background/80 px-8 backdrop-blur-md">
                    <div className="flex flex-1 items-center gap-3">
                        <div className="group relative flex flex-1 items-center">
                            <Search className="absolute left-4 h-4 w-4 text-white/40 transition-colors group-focus-within:text-brand-400" />
                            <input
                                suppressHydrationWarning
                                type="text"
                                placeholder="Search consumables (e.g. Nitrile Gloves, Safety Shoes)..."
                                className="h-12 w-full rounded-2xl border border-white/10 bg-white/5 pl-12 pr-4 text-sm text-white placeholder:text-white/20 outline-none ring-brand-500/20 transition-all focus:border-brand-500/50 focus:bg-white/10 focus:ring-4"
                            />
                        </div>
                        <button suppressHydrationWarning className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/60 transition-all hover:bg-white/10 hover:text-white">
                            <SlidersHorizontal size={20} />
                        </button>
                    </div>

                    <div className="flex items-center gap-4">
                        <button suppressHydrationWarning className="flex items-center gap-2 rounded-2xl border border-brand-500/20 bg-brand-500/10 px-5 py-3 font-medium text-brand-400 transition-all hover:bg-brand-500/20">
                            <ShoppingCart size={18} />
                            <span>Cart (0)</span>
                        </button>
                    </div>
                </div>

                <div className="p-8">
                    {children}
                </div>
            </main>
        </div>
    );
};

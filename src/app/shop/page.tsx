"use client";

import React, { useState } from "react";
import { PRODUCTS, CATEGORIES } from "@/lib/catalog";
import { ProductCard } from "@/components/shop/ProductCard";
import { LayoutGrid, List, Filter, ChevronDown, Package } from "lucide-react";
import { cn } from "@/lib/utils";
import { AnimatePresence } from "framer-motion";

export default function ShopPage() {
    const [selectedCategory, setSelectedCategory] = useState("ALL");
    const [sortBy, setSortBy] = useState("newest");
    const [isMounted, setIsMounted] = React.useState(false);

    React.useEffect(() => {
        setIsMounted(true);
    }, []);

    if (!isMounted) return null;

    const filteredProducts = PRODUCTS.filter(p =>
        selectedCategory === "ALL" || p.category === selectedCategory
    );

    return (
        <div className="flex flex-col gap-8" suppressHydrationWarning>
            {/* Header & Controls */}
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="font-heading text-3xl font-bold tracking-tight text-white">Product Catalog</h1>
                    <p className="text-sm text-white/40">Showing {filteredProducts.length} items for your location</p>
                </div>

                <div className="flex items-center gap-3">
                    <div className="flex items-center rounded-xl border border-white/10 bg-white/5 p-1">
                        <button suppressHydrationWarning className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-white shadow-lg shadow-brand-500/20">
                            <LayoutGrid size={18} />
                        </button>
                        <button suppressHydrationWarning className="flex h-9 w-9 items-center justify-center rounded-lg text-white/40 transition-colors hover:bg-white/5 hover:text-white">
                            <List size={18} />
                        </button>
                    </div>

                    <button suppressHydrationWarning className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10">
                        <span>Sort: {sortBy === "price_asc" ? "Price Low-High" : "Newest"}</span>
                        <ChevronDown size={16} className="text-white/40" />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
                {/* Sidebar Filters */}
                <aside className="space-y-6 lg:col-span-1">
                    <div className="glass-panel rounded-3xl p-6">
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="text-sm font-bold uppercase tracking-widest text-white/40">Categories</h3>
                            <Filter size={14} className="text-white/20" />
                        </div>
                        <div className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
                            {CATEGORIES.map((cat) => (
                                <button
                                    key={cat}
                                    onClick={() => setSelectedCategory(cat)}
                                    className={cn(
                                        "flex items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200",
                                        selectedCategory === cat
                                            ? "bg-brand-500/10 text-brand-400"
                                            : "text-white/50 hover:bg-white/5 hover:text-white"
                                    )}
                                >
                                    <span>{cat}</span>
                                    {selectedCategory === cat && <div className="h-1 w-1 rounded-full bg-brand-400" />}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="glass-panel space-y-4 rounded-3xl p-6">
                        <h3 className="text-sm font-bold uppercase tracking-widest text-white/40">Catalog Mode</h3>
                        <div className="space-y-3">
                            <label className="flex cursor-pointer items-center gap-3">
                                <input type="checkbox" className="h-4 w-4 rounded border-brand-500 bg-black/50 text-brand-500 focus:ring-brand-500/30" defaultChecked />
                                <span className="text-xs text-white/70">Global Common Catalog</span>
                            </label>
                            <label className="flex cursor-pointer items-center gap-3">
                                <input type="checkbox" className="h-4 w-4 rounded border-white/10 bg-black/50 text-brand-500 focus:ring-brand-500/30" />
                                <span className="text-xs text-white/30">Custom Contract Catalog</span>
                            </label>
                        </div>
                    </div>
                </aside>

                {/* Product Grid */}
                <div className="lg:col-span-3">
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                        <AnimatePresence mode="popLayout">
                            {filteredProducts.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </AnimatePresence>
                    </div>

                    {filteredProducts.length === 0 && (
                        <div className="flex h-64 w-full flex-col items-center justify-center rounded-3xl border border-dashed border-white/10 bg-white/5 text-center">
                            <Package size={48} className="mb-4 text-white/10" />
                            <h3 className="text-lg font-medium text-white/60">No products found</h3>
                            <p className="text-sm text-white/30 text-balance">Try changing the category or search query.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

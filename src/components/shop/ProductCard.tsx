"use client";

import React from "react";
import { Product } from "@/lib/catalog";
import { ShoppingCart, Package, Info, AlertCircle, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface ProductCardProps {
    product: Product;
}

export const ProductCard = ({ product }: ProductCardProps) => {
    const isLowStock = product.stock < product.moq;

    return (
        <motion.div
            layout
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="interactive-card group flex flex-col overflow-hidden rounded-3xl"
        >
            <div className="relative aspect-square w-full overflow-hidden bg-white/5 p-8">
                <div className="flex h-full w-full items-center justify-center rounded-2xl bg-gradient-to-br from-white/10 to-transparent shadow-inner">
                    <Package size={64} className="text-white/10 transition-transform duration-500 group-hover:scale-110 group-hover:text-white/20" />
                </div>

                {/* Badges */}
                <div className="absolute left-3 top-3 z-10 flex gap-2">
                    <div className="rounded-lg bg-black/60 px-2 py-1 text-[10px] font-bold text-white backdrop-blur-md">
                        {product.code}
                    </div>
                    {product.isPrivate && (
                        <div className="flex items-center gap-1 rounded-lg bg-purple-500/80 px-2 py-1 text-[9px] font-bold text-white backdrop-blur-md shadow-lg shadow-purple-500/20">
                            <Lock size={10} />
                            <span className="uppercase tracking-widest">Org Private</span>
                        </div>
                    )}
                    {isLowStock && (
                        <span className="flex items-center gap-1 rounded-lg bg-red-500/80 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
                            <AlertCircle size={10} />
                            Low Stock
                        </span>
                    )}
                </div>

                <div className="absolute right-3 top-3">
                    <button className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/40 backdrop-blur-md transition-colors hover:bg-white/20 hover:text-white">
                        <Info size={16} />
                    </button>
                </div>
            </div>

            <div className="flex flex-1 flex-col p-5">
                <div className="mb-1 flex items-center justify-between">
                    <span className="text-[10px] font-mono text-white/30">{product.code}</span>
                    <span className="text-sm font-bold text-white">₹{product.price} <span className="text-[10px] font-normal text-white/40">/{product.uom}</span></span>
                </div>
                <h3 className="mb-4 line-clamp-2 text-sm font-semibold leading-tight text-white/90 group-hover:text-white">
                    {product.name}
                </h3>

                <div className="mt-auto space-y-3">
                    <div className="flex items-center justify-between text-[11px]">
                        <span className="text-white/40">MOQ: <span className="font-medium text-white/70">{product.moq} {product.uom}</span></span>
                        <span className={cn(
                            "font-medium",
                            isLowStock ? "text-red-400" : "text-green-400"
                        )}>
                            {product.stock} {product.uom} left
                        </span>
                    </div>

                    <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/5 py-2.5 text-xs font-bold text-white transition-all hover:bg-brand-500 group-hover:shadow-[0_0_20px_rgba(99,102,241,0.3)]">
                        <ShoppingCart size={14} />
                        <span>Add to Cart</span>
                    </button>
                </div>
            </div>
        </motion.div>
    );
};

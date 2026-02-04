"use client";

import React from "react";
import { AggregatorSidebar } from "@/components/layout/AggregatorSidebar";

export default function AggregatorLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="theme-aggregator">
            <AggregatorSidebar />
            {children}
        </div>
    );
}

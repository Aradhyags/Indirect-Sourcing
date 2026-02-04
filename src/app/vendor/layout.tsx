"use client";

import React, { Suspense } from "react";
import { VendorSidebar } from "@/components/layout/VendorSidebar";

export default function VendorLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="theme-vendor">
            <Suspense fallback={<div className="w-64" />}>
                <VendorSidebar />
            </Suspense>
            {children}
        </div>
    );
}

"use client";

import React from "react";
import { ContractManager } from "@/components/admin/ContractManager";

export default function AggregatorContractsPage() {
    return (
        <div className="space-y-8">
            <div>
                <h1 className="font-heading text-3xl font-bold tracking-tight text-white uppercase italic">
                    Vendor Contracts
                </h1>
                <p className="text-white/40">Manage contracts with your supplier network</p>
            </div>

            <ContractManager />
        </div>
    );
}

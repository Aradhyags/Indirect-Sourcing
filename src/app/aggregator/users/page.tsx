"use client";

import React from "react";
import { UserManagement } from "@/components/admin/UserManagement";

export default function AggregatorUsersPage() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="font-heading text-3xl font-bold tracking-tight text-white uppercase italic">
                    Platform Users
                </h1>
                <p className="text-white/40">Manage all users across customers and vendors</p>
            </div>

            <UserManagement />
        </div>
    );
}

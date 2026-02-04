"use client";

import React from "react";
import Link from "next/link";
import { ShieldX, ArrowLeft } from "lucide-react";

export default function UnauthorizedPage() {
    return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
            <div className="text-center max-w-md">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-red-500/10 border border-red-500/20 mb-6">
                    <ShieldX size={40} className="text-red-400" />
                </div>

                <h1 className="text-2xl font-bold text-white mb-2">Access Denied</h1>
                <p className="text-white/40 mb-8">
                    You don't have permission to access this page. Please contact your administrator if you believe this is an error.
                </p>

                <Link
                    href="/login"
                    className="inline-flex items-center gap-2 rounded-xl bg-white/10 border border-white/20 px-6 py-3 text-white font-medium hover:bg-white/20 transition-colors"
                >
                    <ArrowLeft size={18} />
                    Back to Login
                </Link>
            </div>
        </div>
    );
}

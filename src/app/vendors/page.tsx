"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function VendorsRedirect() {
    const router = useRouter();

    useEffect(() => {
        // Redirect to aggregator vendors management page
        router.replace("/aggregator/vendors");
    }, [router]);

    return (
        <div className="flex items-center justify-center h-[60vh]">
            <p className="text-white/40">Redirecting to Vendors...</p>
        </div>
    );
}

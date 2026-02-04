import { NextRequest, NextResponse } from "next/server";

// Routes that don't require authentication
const PUBLIC_ROUTES = ["/login", "/api/auth"];

// Route access by entity type
const ROUTE_ACCESS: Record<string, string[]> = {
    "/aggregator": ["AGGREGATOR"],
    "/vendor": ["VENDOR", "AGGREGATOR"],
    // Customer routes are accessible by AGGREGATOR (for support) and CUSTOMER users
};

export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // Allow public routes
    if (PUBLIC_ROUTES.some(route => pathname.startsWith(route))) {
        return NextResponse.next();
    }

    // Allow API routes (they handle their own auth)
    if (pathname.startsWith("/api/")) {
        return NextResponse.next();
    }

    // Allow static files
    if (pathname.startsWith("/_next/") || pathname.includes(".")) {
        return NextResponse.next();
    }

    // Get session from cookie
    const sessionCookie = request.cookies.get("session");

    // No session - redirect to login
    if (!sessionCookie?.value) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("redirect", pathname);
        return NextResponse.redirect(loginUrl);
    }

    try {
        const session = JSON.parse(sessionCookie.value);
        const { entityType, orgId, supplierId } = session;

        // Check route access based on entity type

        // Aggregator routes - only AGGREGATOR users
        if (pathname.startsWith("/aggregator")) {
            if (entityType !== "AGGREGATOR") {
                return NextResponse.redirect(new URL("/unauthorized", request.url));
            }
            return NextResponse.next();
        }

        // Vendor routes - VENDOR and AGGREGATOR (for support)
        if (pathname.startsWith("/vendor")) {
            if (entityType !== "VENDOR" && entityType !== "AGGREGATOR") {
                return NextResponse.redirect(new URL("/unauthorized", request.url));
            }

            // If VENDOR, ensure they can only access their own data
            if (entityType === "VENDOR") {
                const urlVendorId = request.nextUrl.searchParams.get("vendorId");
                if (urlVendorId && urlVendorId !== supplierId) {
                    return NextResponse.redirect(new URL("/unauthorized", request.url));
                }
                // Ensure vendorId is always in the URL for vendors
                if (!urlVendorId) {
                    const url = new URL(pathname, request.url);
                    url.searchParams.set("vendorId", supplierId);
                    return NextResponse.redirect(url);
                }
            }
            return NextResponse.next();
        }

        // Customer portal routes (default)
        // Accessible by CUSTOMER and AGGREGATOR
        if (entityType === "VENDOR") {
            // Vendors should not access customer portal
            return NextResponse.redirect(new URL(`/vendor?vendorId=${supplierId}`, request.url));
        }

        // For CUSTOMER users, ensure orgId is in URL
        if (entityType === "CUSTOMER") {
            const urlOrgId = request.nextUrl.searchParams.get("orgId");
            if (!urlOrgId && orgId) {
                const url = new URL(pathname, request.url);
                url.searchParams.set("orgId", orgId);
                return NextResponse.redirect(url);
            }
            // Prevent access to other orgs
            if (urlOrgId && urlOrgId !== orgId) {
                return NextResponse.redirect(new URL("/unauthorized", request.url));
            }
        }

        return NextResponse.next();

    } catch (error) {
        // Invalid session - redirect to login
        const response = NextResponse.redirect(new URL("/login", request.url));
        response.cookies.delete("session");
        return response;
    }
}

export const config = {
    matcher: [
        /*
         * Match all request paths except:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         */
        "/((?!_next/static|_next/image|favicon.ico).*)",
    ],
};

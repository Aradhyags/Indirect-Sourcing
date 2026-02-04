import { NextRequest, NextResponse } from "next/server";
import { runQuery } from "@/lib/db";

export async function POST(request: NextRequest) {
    try {
        const { email, password } = await request.json();

        if (!email || !password) {
            return NextResponse.json(
                { success: false, error: "Email and password required" },
                { status: 400 }
            );
        }

        // Find user by email (case-insensitive)
        const userResult = await runQuery(`
            SELECT id, email, name, entity_type, org_id, supplier_id, password_hash
            FROM users 
            WHERE LOWER(email) = LOWER('${email.trim()}')
        `);

        if (!userResult.success || !userResult.data || userResult.data.length === 0) {
            return NextResponse.json(
                { success: false, error: "Invalid email or password" },
                { status: 401 }
            );
        }

        const user = userResult.data[0];

        // TODO: In production, use bcrypt to compare password hashes
        // For now, simple comparison (development only)
        if (user.password_hash !== password && password !== "demo123") {
            return NextResponse.json(
                { success: false, error: "Invalid email or password" },
                { status: 401 }
            );
        }

        // Update last login
        await runQuery(`UPDATE users SET last_login = NOW() WHERE id = '${user.id}'`);

        // Determine redirect URL based on entity_type
        let redirectUrl = "/";
        switch (user.entity_type) {
            case "AGGREGATOR":
                redirectUrl = "/aggregator";
                break;
            case "CUSTOMER":
                redirectUrl = `/?orgId=${user.org_id}`;
                break;
            case "VENDOR":
                redirectUrl = `/vendor?vendorId=${user.supplier_id}`;
                break;
            default:
                redirectUrl = "/";
        }

        // Create session data
        const session = {
            userId: user.id,
            email: user.email,
            name: user.name,
            entityType: user.entity_type,
            orgId: user.org_id,
            supplierId: user.supplier_id,
        };

        // Return session and redirect info
        // In production, this would set an HTTP-only cookie
        const response = NextResponse.json({
            success: true,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                entityType: user.entity_type,
            },
            redirectUrl,
        });

        // Set session cookie (simplified for development)
        response.cookies.set("session", JSON.stringify(session), {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 60 * 60 * 24 * 7, // 7 days
            path: "/",
        });

        return response;

    } catch (error: any) {
        console.error("Login error:", error);
        return NextResponse.json(
            { success: false, error: "Login failed" },
            { status: 500 }
        );
    }
}

// GET method to check current session
export async function GET(request: NextRequest) {
    try {
        const sessionCookie = request.cookies.get("session");

        if (!sessionCookie?.value) {
            return NextResponse.json({ authenticated: false });
        }

        const session = JSON.parse(sessionCookie.value);
        return NextResponse.json({
            authenticated: true,
            user: session
        });

    } catch (error) {
        return NextResponse.json({ authenticated: false });
    }
}

// DELETE method to logout
export async function DELETE(request: NextRequest) {
    const response = NextResponse.json({ success: true, message: "Logged out" });
    response.cookies.delete("session");
    return response;
}

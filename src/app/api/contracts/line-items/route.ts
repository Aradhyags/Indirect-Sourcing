import { NextRequest, NextResponse } from "next/server";
import { runQuery } from "@/lib/db";

// GET: Get line items for a contract
export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const contractId = searchParams.get("contractId");

    if (!contractId) {
        return NextResponse.json({ success: false, error: "contractId required" }, { status: 400 });
    }

    const sql = `
        SELECT 
            cli.*,
            p.description as product_name,
            p.material_code,
            p.category,
            p.uom
        FROM contract_line_items cli
        JOIN products p ON cli.product_id = p.id
        WHERE cli.contract_id = '${contractId}'
        ORDER BY p.material_code
    `;

    const result = await runQuery(sql);
    return NextResponse.json(result);
}

// POST: Add line item to contract
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { contractId, productId, contractedPrice, minOrderQty = 1, maxOrderQty, leadTimeDays = 7 } = body;

        if (!contractId || !productId || !contractedPrice) {
            return NextResponse.json({ success: false, error: "contractId, productId, and contractedPrice are required" }, { status: 400 });
        }

        // Check if already exists
        const existsRes = await runQuery(`SELECT id FROM contract_line_items WHERE contract_id = '${contractId}' AND product_id = '${productId}'`);
        if ((existsRes.data || existsRes.rows || []).length > 0) {
            return NextResponse.json({ success: false, error: "Product already in contract" }, { status: 400 });
        }

        const sql = `
            INSERT INTO contract_line_items (contract_id, product_id, contracted_price, min_order_qty, max_order_qty, lead_time_days)
            VALUES ('${contractId}', '${productId}', ${contractedPrice}, ${minOrderQty}, ${maxOrderQty || 'NULL'}, ${leadTimeDays})
            RETURNING id
        `;

        const result = await runQuery(sql);
        return NextResponse.json({ success: true, id: (result.data || result.rows || [])[0]?.id });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

// DELETE: Remove line item
export async function DELETE(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const lineItemId = searchParams.get("id");

    if (!lineItemId) {
        return NextResponse.json({ success: false, error: "id required" }, { status: 400 });
    }

    await runQuery(`DELETE FROM contract_line_items WHERE id = '${lineItemId}'`);
    return NextResponse.json({ success: true });
}

// PUT: Update line item
export async function PUT(req: NextRequest) {
    try {
        const body = await req.json();
        const { lineItemId, contractedPrice, minOrderQty, maxOrderQty, leadTimeDays } = body;

        if (!lineItemId) {
            return NextResponse.json({ success: false, error: "lineItemId required" }, { status: 400 });
        }

        const updates: string[] = [];
        if (contractedPrice !== undefined) updates.push(`contracted_price = ${contractedPrice}`);
        if (minOrderQty !== undefined) updates.push(`min_order_qty = ${minOrderQty}`);
        if (maxOrderQty !== undefined) updates.push(`max_order_qty = ${maxOrderQty || 'NULL'}`);
        if (leadTimeDays !== undefined) updates.push(`lead_time_days = ${leadTimeDays}`);

        if (updates.length === 0) {
            return NextResponse.json({ success: false, error: "No fields to update" }, { status: 400 });
        }

        await runQuery(`UPDATE contract_line_items SET ${updates.join(", ")} WHERE id = '${lineItemId}'`);
        return NextResponse.json({ success: true });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

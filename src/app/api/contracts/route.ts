import { NextRequest, NextResponse } from "next/server";
import { runQuery } from "@/lib/db";

// GET: List contracts (with optional filters)
export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const orgId = searchParams.get("orgId");
    const vendorId = searchParams.get("vendorId");
    const status = searchParams.get("status");

    let sql = `
        SELECT 
            vc.*,
            s.name as vendor_name,
            s.email as vendor_email,
            o.name as org_name,
            (SELECT COUNT(*) FROM contract_line_items WHERE contract_id = vc.id) as item_count
        FROM vendor_contracts vc
        LEFT JOIN suppliers s ON vc.vendor_id = s.id
        LEFT JOIN organizations o ON vc.org_id = o.id
        WHERE 1=1
    `;

    if (orgId) sql += ` AND vc.org_id = '${orgId}'`;
    if (vendorId) sql += ` AND vc.vendor_id = '${vendorId}'`;
    if (status) sql += ` AND vc.status = '${status}'`;

    sql += ` ORDER BY vc.created_at DESC`;

    const result = await runQuery(sql);
    return NextResponse.json(result);
}

// POST: Create new contract
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const {
            orgId,
            vendorId,
            contractType = "OPEN",
            startDate,
            endDate,
            totalValueCap = 0,
            paymentTerms = "NET30",
            deliveryTerms,
            lineItems = []
        } = body;

        if (!vendorId) {
            return NextResponse.json({ success: false, error: "vendorId is required" }, { status: 400 });
        }

        // Check if an active or draft contract already exists for this vendor
        const existingContractRes = await runQuery(`
            SELECT id, contract_number, status 
            FROM vendor_contracts 
            WHERE vendor_id = '${vendorId}' 
            AND status IN ('ACTIVE', 'DRAFT')
            LIMIT 1
        `);
        const existingContract = (existingContractRes.data || existingContractRes.rows || [])[0];

        if (existingContract) {
            return NextResponse.json({
                success: false,
                error: `A ${existingContract.status.toLowerCase()} contract (${existingContract.contract_number}) already exists for this vendor. Please use the existing contract or close it first.`
            }, { status: 400 });
        }

        // Generate contract number: VC-YYYY-NNNN
        const year = new Date().getFullYear();
        const countRes = await runQuery(`SELECT COUNT(*) as count FROM vendor_contracts WHERE contract_number LIKE 'VC-${year}-%'`);
        const count = parseInt((countRes.data || countRes.rows || [])[0]?.count || "0") + 1;
        const contractNumber = `VC-${year}-${String(count).padStart(4, "0")}`;

        // Create contract
        const insertSql = `
            INSERT INTO vendor_contracts (
                org_id, vendor_id, contract_number, contract_type, status,
                start_date, end_date, total_value_cap, payment_terms, delivery_terms
            ) VALUES (
                ${orgId ? `'${orgId}'` : 'NULL'}, '${vendorId}', '${contractNumber}', '${contractType}', 'DRAFT',
                ${startDate ? `'${startDate}'` : 'NULL'}, 
                ${endDate ? `'${endDate}'` : 'NULL'}, 
                ${totalValueCap}, 
                '${paymentTerms}', 
                ${deliveryTerms ? `'${deliveryTerms}'` : 'NULL'}
            )
            RETURNING id, contract_number
        `;

        const insertRes = await runQuery(insertSql);
        const contractId = (insertRes.data || insertRes.rows || [])[0]?.id;

        if (!contractId) {
            return NextResponse.json({ success: false, error: "Failed to create contract" }, { status: 500 });
        }

        // Add line items if provided
        if (lineItems.length > 0) {
            for (const item of lineItems) {
                await runQuery(`
                    INSERT INTO contract_line_items (contract_id, product_id, contracted_price, min_order_qty, max_order_qty, lead_time_days)
                    VALUES ('${contractId}', '${item.productId}', ${item.contractedPrice}, ${item.minOrderQty || 1}, ${item.maxOrderQty || 'NULL'}, ${item.leadTimeDays || 7})
                `);
            }
        }

        return NextResponse.json({
            success: true,
            contractId,
            contractNumber,
            message: "Contract created successfully"
        });
    } catch (error: any) {
        console.error("Contract creation error:", error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

// PUT: Update contract status
export async function PUT(req: NextRequest) {
    try {
        const body = await req.json();
        const { contractId, status, startDate, endDate, totalValueCap } = body;

        if (!contractId) {
            return NextResponse.json({ success: false, error: "contractId is required" }, { status: 400 });
        }

        let updates: string[] = [];
        if (status) updates.push(`status = '${status}'`);
        if (startDate) updates.push(`start_date = '${startDate}'`);
        if (endDate) updates.push(`end_date = '${endDate}'`);
        if (totalValueCap !== undefined) updates.push(`total_value_cap = ${totalValueCap}`);
        updates.push(`updated_at = NOW()`);

        const sql = `UPDATE vendor_contracts SET ${updates.join(", ")} WHERE id = '${contractId}'`;
        await runQuery(sql);

        return NextResponse.json({ success: true, message: "Contract updated" });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

// DELETE: Delete a contract (and its line items)
export async function DELETE(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const contractId = searchParams.get("contractId");

        if (!contractId) {
            return NextResponse.json({ success: false, error: "contractId is required" }, { status: 400 });
        }

        // First delete all line items
        await runQuery(`DELETE FROM contract_line_items WHERE contract_id = '${contractId}'`);

        // Then delete the contract
        await runQuery(`DELETE FROM vendor_contracts WHERE id = '${contractId}'`);

        return NextResponse.json({ success: true, message: "Contract deleted" });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

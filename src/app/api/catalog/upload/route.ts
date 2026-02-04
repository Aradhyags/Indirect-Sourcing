import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";

// Function to run SQL queries against the remote DB
async function runQuery(sql: string) {
    const res = await fetch("https://indsource.aradhya.gs/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql })
    });
    return await res.json();
}

export async function POST(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action");
    const orgId = searchParams.get("orgId");

    if (action === "parse") {
        const formData = await req.formData();
        const file = formData.get("file") as File;
        if (!file) return NextResponse.json({ success: false, error: "No file uploaded" }, { status: 400 });

        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(worksheet);

        // Fetch existing material codes for duplicate detection
        const existingRes = await runQuery(`SELECT material_code FROM products WHERE org_id = '${orgId}'`);
        const existingCodes = new Set((existingRes.success ? existingRes.data || existingRes.rows || [] : []).map((p: any) => p.material_code));

        // Map column names to internal fields
        const mappedData = data.map((row: any) => {
            const materialCode = String(row["Material Code"] || "");
            const isOrgSpecific = String(row["Org.specific"] || "").toUpperCase() === "YES";
            return {
                materialCode,
                description: row["Material Description"],
                category: row["Category"],
                subCategory: row["Sub Category"],
                uom: row["UOM"],
                currency: row["Currency"],
                unitPrice: row["Unit Price"],
                moq: row["MOQ"],
                aac: row["AAC (Average Annual Consumption)"],
                reorderLevel: row["Reorder Qty"],
                reorderPoint: row["Reorder Point"],
                leadTime: row["Replenishment Lead Time (Days)"],
                manufacturer: row["Manufacturer"],
                remarks: row["Remarks"],
                isOrgSpecific,
                siteCode: row["Site Code (If NO to Org.specific)"],
                isDuplicate: existingCodes.has(materialCode)
            };
        });

        return NextResponse.json({ success: true, data: mappedData });
    }

    if (action === "commit") {
        const { items, orgId } = await req.json();
        if (!items || !orgId) return NextResponse.json({ success: false, error: "Missing items or orgId" }, { status: 400 });

        // 1. Fetch sites for this org to resolve site codes
        const sitesRes = await runQuery(`SELECT id, entity_code FROM entities WHERE org_id = '${orgId}'`);
        const sites = sitesRes.success ? sitesRes.data || sitesRes.rows || [] : [];
        const siteMap = new Map(sites.map((s: any) => [String(s.entity_code || "").toLowerCase(), s.id]));

        const results = [];
        for (const item of items) {
            const isSiteSpecific = !item.isOrgSpecific;
            const siteId = isSiteSpecific ? siteMap.get(String(item.siteCode || "").toLowerCase()) : null;

            const sql = `
                INSERT INTO products (
                    org_id, material_code, description, category, sub_category, uom, currency, 
                    base_price, moq, aac, reorder_qty, reorder_point, 
                    replenishment_lead_time, manufacturer, remarks, is_site_specific, site_id
                ) VALUES (
                    '${orgId}',
                    '${item.materialCode.replace(/'/g, "''")}',
                    '${item.description.replace(/'/g, "''")}',
                    '${item.category?.replace(/'/g, "''") || ""}',
                    '${item.subCategory?.replace(/'/g, "''") || ""}',
                    '${item.uom.replace(/'/g, "''")}',
                    '${item.currency || "INR"}',
                    ${parseFloat(item.unitPrice) || 0},
                    ${parseInt(item.moq) || 1},
                    ${parseInt(item.aac) || 0},
                    ${parseInt(item.reorderLevel) || 0},
                    ${parseInt(item.reorderPoint) || 0},
                    ${parseInt(item.leadTime) || 0},
                    '${item.manufacturer?.replace(/'/g, "''") || ""}',
                    '${item.remarks?.replace(/'/g, "''") || ""}',
                    ${isSiteSpecific ? "TRUE" : "FALSE"},
                    ${siteId ? `'${siteId}'` : "NULL"}
                )
                ON CONFLICT (material_code) DO UPDATE SET
                    description = EXCLUDED.description,
                    category = EXCLUDED.category,
                    sub_category = EXCLUDED.sub_category,
                    uom = EXCLUDED.uom,
                    currency = EXCLUDED.currency,
                    base_price = EXCLUDED.base_price,
                    moq = EXCLUDED.moq,
                    aac = EXCLUDED.aac,
                    reorder_qty = EXCLUDED.reorder_qty,
                    reorder_point = EXCLUDED.reorder_point,
                    replenishment_lead_time = EXCLUDED.replenishment_lead_time,
                    manufacturer = EXCLUDED.manufacturer,
                    remarks = EXCLUDED.remarks,
                    is_site_specific = EXCLUDED.is_site_specific,
                    site_id = EXCLUDED.site_id
            `;

            const res = await runQuery(sql);
            results.push({ materialCode: item.materialCode, success: res.success, error: res.error });
        }

        // Log this bulk upload to history
        const successCount = results.filter(r => r.success).length;
        const status = successCount === items.length ? 'success' : (successCount > 0 ? 'partial' : 'failed');
        await runQuery(`
            INSERT INTO bulk_upload_logs (org_id, action_type, item_count, status, created_at)
            VALUES ('${orgId}', 'Catalog Update', ${items.length}, '${status}', NOW())
        `);

        return NextResponse.json({ success: true, results });
    }

    return NextResponse.json({ success: false, error: "Invalid action" }, { status: 400 });
}

// GET handler for fetching history
export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action");
    const orgId = searchParams.get("orgId");

    if (action === "history" && orgId) {
        try {
            const res = await runQuery(`
                SELECT action_type, item_count, status, created_at 
                FROM bulk_upload_logs 
                WHERE org_id = '${orgId}' 
                ORDER BY created_at DESC 
                LIMIT 10
            `);
            // If table doesn't exist or error, return empty array
            if (!res.success) {
                return NextResponse.json({ success: true, data: [] });
            }
            return NextResponse.json({ success: true, data: res.data || res.rows || [] });
        } catch (e) {
            console.error('Error fetching history:', e);
            return NextResponse.json({ success: true, data: [] });
        }
    }

    return NextResponse.json({ success: false, error: "Invalid request" }, { status: 400 });
}


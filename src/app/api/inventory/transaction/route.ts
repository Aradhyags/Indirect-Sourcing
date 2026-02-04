import { NextRequest, NextResponse } from "next/server";

// Function to run SQL queries against the remote DB
async function runQuery(sql: string) {
    const res = await fetch("https://indsource.aradhya.gs/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql })
    });
    return await res.json();
}

// POST - Create a new inventory transaction (receipt or issue)
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { orgId, entityId, productId, transactionType, quantity, referenceNo, remarks, transactionDate, createdBy } = body;

        if (!orgId || !entityId || !productId || !transactionType || !quantity) {
            return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 });
        }

        // Validate transaction type
        if (!["RECEIPT", "ISSUE"].includes(transactionType)) {
            return NextResponse.json({ success: false, error: "Invalid transaction type. Must be RECEIPT or ISSUE" }, { status: 400 });
        }

        // Insert transaction record
        const txnDate = transactionDate || new Date().toISOString();
        const safeRef = (referenceNo || "").replace(/'/g, "''");
        const safeRemarks = (remarks || "").replace(/'/g, "''");
        const safeCreatedBy = (createdBy || "").replace(/'/g, "''");

        const insertSql = `
            INSERT INTO inventory_transactions (org_id, entity_id, product_id, transaction_type, quantity, reference_no, remarks, transaction_date, created_by)
            VALUES ('${orgId}', '${entityId}', '${productId}', '${transactionType}', ${quantity}, '${safeRef}', '${safeRemarks}', '${txnDate}', '${safeCreatedBy}')
            RETURNING id
        `;

        const txnRes = await runQuery(insertSql);
        if (!txnRes.success) {
            return NextResponse.json({ success: false, error: txnRes.error || "Failed to create transaction" }, { status: 500 });
        }
        const transactionId = (txnRes.data || txnRes.rows || [])[0]?.id || 'unknown';

        // Update inventory stock
        // First check if inventory record exists
        const checkSql = `SELECT id, current_stock FROM inventory WHERE warehouse_id = '${entityId}' AND product_id = '${productId}'`;
        const checkRes = await runQuery(checkSql);

        const stockChange = transactionType === "RECEIPT" ? quantity : -quantity;
        const existingRecords = checkRes.data || checkRes.rows || [];

        if (checkRes.success && existingRecords.length > 0) {
            // Update existing inventory
            const updateSql = `
                UPDATE inventory 
                SET current_stock = GREATEST(0, COALESCE(current_stock, 0) + ${stockChange})
                WHERE warehouse_id = '${entityId}' AND product_id = '${productId}'
            `;
            const updateRes = await runQuery(updateSql);
            console.log('Inventory update result:', updateRes);
        } else {
            // Create new inventory record (only for receipts or positive adjustment)
            if (transactionType === "RECEIPT") {
                const insertInvSql = `
                    INSERT INTO inventory (id, warehouse_id, product_id, current_stock, aggregator_stock, in_transit_stock, rop_level_1, rop_level_2)
                    VALUES (gen_random_uuid(), '${entityId}', '${productId}', ${quantity}, 0, 0, 10, 5)
                `;
                const insertRes = await runQuery(insertInvSql);
                console.log('Inventory insert result:', insertRes);
            }
        }

        // After ISSUE: Check if stock fell below ROP and trigger replenishment
        let alertTriggered = null;
        if (transactionType === "ISSUE") {
            // Get updated stock level and ROP thresholds
            const stockCheckSql = `
                SELECT i.current_stock, i.rop_level_1, i.rop_level_2, p.reorder_qty, p.description as product_name, p.material_code
                FROM inventory i
                JOIN products p ON i.product_id = p.id
                WHERE i.warehouse_id = '${entityId}' AND i.product_id = '${productId}'
            `;
            const stockCheckRes = await runQuery(stockCheckSql);
            const stockData = (stockCheckRes.data || stockCheckRes.rows || [])[0];

            if (stockData) {
                const currentStock = stockData.current_stock || 0;
                const rop1 = stockData.rop_level_1 || 10;
                const rop2 = stockData.rop_level_2 || 5;
                const reorderQty = stockData.reorder_qty || 100;

                // Check if stock is below ROP Level 1 (Warning) or ROP Level 2 (Critical)
                if (currentStock <= rop2) {
                    // CRITICAL: Stock at or below ROP Level 2 - Auto-create Purchase Requisition
                    alertTriggered = "CRITICAL";

                    // Check if there's already a pending PR for this item
                    const existingPrSql = `
                        SELECT id FROM purchase_orders 
                        WHERE product_id = '${productId}' 
                        AND requesting_entity_id = '${entityId}' 
                        AND status IN ('PR_PENDING_APPROVAL', 'PENDING', 'SENT')
                        LIMIT 1
                    `;
                    const existingPr = await runQuery(existingPrSql);
                    const hasPendingPr = (existingPr.data || existingPr.rows || []).length > 0;

                    if (!hasPendingPr) {
                        // Check for active vendor contract for this product
                        const contractCheckSql = `
                            SELECT 
                                vc.id as contract_id,
                                vc.vendor_id,
                                vc.contract_number,
                                vc.total_value_cap,
                                vc.utilized_value,
                                cli.contracted_price,
                                cli.lead_time_days,
                                s.name as vendor_name,
                                s.email as vendor_email
                            FROM contract_line_items cli
                            JOIN vendor_contracts vc ON cli.contract_id = vc.id
                            JOIN suppliers s ON vc.vendor_id = s.id
                            WHERE cli.product_id = '${productId}'
                            AND vc.org_id = '${orgId}'
                            AND vc.status = 'ACTIVE'
                            AND (vc.end_date IS NULL OR vc.end_date >= CURRENT_DATE)
                            LIMIT 1
                        `;
                        const contractRes = await runQuery(contractCheckSql);
                        const activeContract = (contractRes.data || contractRes.rows || [])[0];

                        // Get entity name for emails
                        const entityRes = await runQuery(`SELECT name FROM entities WHERE id = '${entityId}'`);
                        const entityName = (entityRes.data || entityRes.rows || [])[0]?.name || 'Unknown Entity';

                        if (activeContract) {
                            // AUTO-RELEASE: Create PO directly with SENT status
                            const poTotal = activeContract.contracted_price * reorderQty;

                            // Check value cap
                            const newUtilized = parseFloat(activeContract.utilized_value || 0) + poTotal;
                            if (activeContract.total_value_cap > 0 && newUtilized > activeContract.total_value_cap) {
                                console.log(`Contract ${activeContract.contract_number} value cap exceeded. Creating PR instead.`);
                                // Fall through to PR creation below
                            } else {
                                // Generate PO number
                                const year = new Date().getFullYear();
                                const poCountRes = await runQuery(`SELECT COUNT(*) as count FROM purchase_orders WHERE po_number LIKE 'PO-${year}-%'`);
                                const poCount = parseInt((poCountRes.data || poCountRes.rows || [])[0]?.count || "0") + 1;
                                const poNumber = `PO-${year}-${String(poCount).padStart(5, "0")}`;

                                // Create auto-released PO
                                const autoPoSql = `
                                    INSERT INTO purchase_orders (
                                        id, org_id, product_id, requesting_entity_id, supplier_id,
                                        ordered_quantity, total_value, status, po_number,
                                        expected_delivery_date, created_at, acknowledged_at
                                    ) VALUES (
                                        gen_random_uuid(), '${orgId}', '${productId}', '${entityId}', '${activeContract.vendor_id}',
                                        ${reorderQty}, ${poTotal}, 'SENT', '${poNumber}',
                                        CURRENT_DATE + INTERVAL '${activeContract.lead_time_days || 7} days', NOW(), NOW()
                                    )
                                    RETURNING id
                                `;
                                await runQuery(autoPoSql);

                                // Update contract utilization
                                await runQuery(`UPDATE vendor_contracts SET utilized_value = ${newUtilized} WHERE id = '${activeContract.contract_id}'`);

                                console.log(`AUTO-RELEASED: PO ${poNumber} to ${activeContract.vendor_name} via contract ${activeContract.contract_number}`);

                                // Send auto-release email to vendor
                                if (activeContract.vendor_email) {
                                    const { sendAutoReleasePONotification } = await import('@/lib/email');
                                    await sendAutoReleasePONotification({
                                        toEmail: activeContract.vendor_email,
                                        vendorName: activeContract.vendor_name,
                                        poNumber: poNumber,
                                        productName: stockData.product_name,
                                        materialCode: stockData.material_code || 'N/A',
                                        quantity: reorderQty,
                                        unitPrice: activeContract.contracted_price,
                                        totalValue: poTotal,
                                        entityName: entityName,
                                        contractNumber: activeContract.contract_number,
                                        expectedDelivery: activeContract.lead_time_days || 7
                                    });
                                    console.log(`Auto-release PO email sent to vendor: ${activeContract.vendor_email}`);
                                }

                                alertTriggered = "CRITICAL";
                                return NextResponse.json({
                                    success: true,
                                    message: `Issue recorded. Auto-released PO ${poNumber} via contract ${activeContract.contract_number}`,
                                    transactionId,
                                    alert: "CRITICAL",
                                    autoReleased: true,
                                    poNumber
                                });
                            }
                        }

                        // No active contract or cap exceeded - create PR for approval
                        const prSql = `
                            INSERT INTO purchase_orders (id, org_id, product_id, requesting_entity_id, ordered_quantity, status, created_at)
                            VALUES (gen_random_uuid(), '${orgId}', '${productId}', '${entityId}', ${reorderQty}, 'PR_PENDING_APPROVAL', NOW())
                        `;
                        const prResult = await runQuery(prSql);
                        console.log('PR creation result:', prResult);
                        console.log(`CRITICAL ALERT: Created PR for ${stockData.product_name}, stock at ${currentStock}`);

                        // Get product category and look up category owner
                        const categoryRes = await runQuery(`SELECT category FROM products WHERE id = '${productId}'`);
                        const productCategory = (categoryRes.data || categoryRes.rows || [])[0]?.category;

                        if (productCategory) {
                            const ownerRes = await runQuery(`SELECT owner_name, owner_email FROM category_owners WHERE category = '${productCategory}'`);
                            const categoryOwner = (ownerRes.data || ownerRes.rows || [])[0];

                            if (categoryOwner?.owner_email) {
                                // Send email notification
                                const { sendPRNotification } = await import('@/lib/email');
                                await sendPRNotification({
                                    toEmail: categoryOwner.owner_email,
                                    categoryOwnerName: categoryOwner.owner_name,
                                    productName: stockData.product_name,
                                    materialCode: stockData.material_code || 'N/A',
                                    quantity: reorderQty,
                                    entityName: entityName,
                                    currentStock: currentStock,
                                    ropLevel: rop2
                                });
                                console.log(`Email notification sent to ${categoryOwner.owner_email} for ${productCategory}`);
                            } else {
                                console.log(`No category owner email found for category: ${productCategory}`);
                            }
                        }
                    }
                } else if (currentStock <= rop1) {
                    // WARNING: Stock at or below ROP Level 1
                    alertTriggered = "WARNING";
                    console.log(`WARNING: ${stockData.product_name} stock at ${currentStock}, approaching ROP (${rop1})`);
                }
            }
        }

        return NextResponse.json({
            success: true,
            message: `${transactionType === "RECEIPT" ? "Receipt" : "Issue"} recorded successfully`,
            transactionId: txnRes.data?.[0]?.id || txnRes.rows?.[0]?.id,
            alert: alertTriggered
        });

    } catch (error: any) {
        console.error("Transaction error:", error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

// GET - Fetch transaction history
export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const orgId = searchParams.get("orgId");
    const entityId = searchParams.get("entityId");
    const productId = searchParams.get("productId");
    const limit = parseInt(searchParams.get("limit") || "50");

    if (!orgId) {
        return NextResponse.json({ success: false, error: "orgId is required" }, { status: 400 });
    }

    let sql = `
        SELECT 
            t.id, t.transaction_type, t.quantity, t.reference_no, t.remarks, 
            t.transaction_date, t.created_by, t.created_at,
            p.description as product_name, p.material_code,
            e.name as entity_name
        FROM inventory_transactions t
        LEFT JOIN products p ON t.product_id = p.id
        LEFT JOIN entities e ON t.entity_id = e.id
        WHERE t.org_id = '${orgId}'
    `;

    if (entityId) {
        sql += ` AND t.entity_id = '${entityId}'`;
    }

    if (productId) {
        sql += ` AND t.product_id = '${productId}'`;
    }

    sql += ` ORDER BY t.transaction_date DESC LIMIT ${limit}`;

    try {
        const res = await runQuery(sql);
        return NextResponse.json({ success: true, data: res.data || res.rows || [] });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

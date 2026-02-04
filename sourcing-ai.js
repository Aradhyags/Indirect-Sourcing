const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const response = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await response.json();
}

async function runDemandScout() {
    console.log("🚀 Starting AI Demand Scout Engine...");

    try {
        // 1. Fetch inventory joined with product, entity, supplier, and category owners
        const invRes = await runQuery(`
            SELECT 
                i.*, 
                p.description as product_name, 
                p.material_code,
                p.org_id,
                p.category,
                p.base_price,
                p.replenishment_lead_time,
                p.preferred_supplier_id,
                s.name as supplier_name,
                s.email as supplier_email,
                e.name as entity_name,
                e.id as entity_id,
                co.owner_name,
                co.owner_email
            FROM inventory i
            JOIN products p ON i.product_id = p.id
            JOIN entities e ON i.warehouse_id = e.id
            LEFT JOIN suppliers s ON p.preferred_supplier_id = s.id
            LEFT JOIN category_owners co ON p.category = co.category
        `);

        if (!invRes.success) throw new Error(invRes.error);
        const inventory = invRes.rows || [];

        for (const item of inventory) {
            const currentStock = parseFloat(item.current_stock);
            const rop1 = parseFloat(item.rop_level_1 || "0");
            const rop2 = parseFloat(item.rop_level_2 || "0");

            // Trigger at ROP1 (Warning level) OR ROP2 (Critical level)
            if (currentStock > rop1) continue;

            console.log(`\n🔍 Scout found Risk for ${item.material_code} (${item.category}) at ${item.entity_name}`);
            console.log(`   Current: ${currentStock} | ROP1: ${rop1} | ROP2: ${rop2}`);

            // Check if active PR/PO exists
            const existingPR = await runQuery(`
                SELECT id FROM purchase_orders 
                WHERE product_id = '${item.product_id}' 
                AND requesting_entity_id = '${item.entity_id}'
                AND status IN ('PR_PENDING_APPROVAL', 'PENDING', 'SENT', 'BACK_ORDER', 'SHIPPED')
            `);

            if (existingPR.rows && existingPR.rows.length > 0) {
                console.log(`⏭️ Active PR/PO already exists. Skipping.`);
                continue;
            }

            // Check if product has a preferred supplier
            if (!item.preferred_supplier_id) {
                console.log(`⚠️ No preferred supplier set for ${item.material_code}. Skipping.`);
                continue;
            }

            // Calculate order quantity based on ROP replenishment logic
            // Order enough to bring stock back to 2x ROP1 (safety buffer)
            const targetStock = rop1 * 2;
            const orderQty = Math.max(1, Math.ceil(targetStock - currentStock));

            // Calculate total value from product base price
            const unitPrice = parseFloat(item.base_price || "0");
            const totalValue = orderQty * unitPrice;

            const leadTimeDays = parseInt(item.replenishment_lead_time || "7");

            // Calculate Requested Delivery Date
            const reqDate = new Date();
            reqDate.setDate(reqDate.getDate() + leadTimeDays);

            // Determine priority based on stock level
            const isCritical = currentStock <= rop2;
            const priority = isCritical ? "CRITICAL" : "WARNING";

            // 2. Create Requisition for Approval
            console.log(`✨ Triggering PR for ${item.material_code}`);
            console.log(`   Qty: ${orderQty} | Unit: ₹${unitPrice} | Total: ₹${totalValue}`);
            console.log(`   Supplier: ${item.supplier_name} <${item.supplier_email}>`);
            console.log(`   Approver: ${item.owner_name} <${item.owner_email}>`);
            console.log(`   Priority: ${priority}`);

            const insertRes = await runQuery(`
                INSERT INTO purchase_orders (
                    id, org_id, requesting_entity_id, billing_entity_id, shipping_entity_id,
                    product_id, supplier_id, ordered_quantity, total_value, status, vendor_status,
                    requested_delivery_date
                ) VALUES (
                    gen_random_uuid(),
                    '${item.org_id}',
                    '${item.entity_id}',
                    '${item.entity_id}',
                    '${item.entity_id}',
                    '${item.product_id}',
                    '${item.preferred_supplier_id}',
                    ${orderQty},
                    ${totalValue},
                    'PR_PENDING_APPROVAL',
                    'NOT_SENT',
                    '${reqDate.toISOString()}'
                )
            `);

            if (insertRes.success) {
                console.log(`✅ PR Created for approval`);
            } else {
                console.error(`❌ Failed to create PR:`, insertRes.error);
            }
        }

        console.log("\n🏁 AI Demand Scout Cycle Complete.");

    } catch (error) {
        console.error("Scout Error:", error);
    }
}

runDemandScout();

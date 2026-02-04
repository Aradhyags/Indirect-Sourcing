const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const response = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await response.json();
}

async function processFulfillment() {
    console.log("🚛 Starting Aggregator Fulfillment Engine...");

    try {
        // 1. Fetch released POs (SENT status) joined with product lead times
        const poRes = await runQuery(`
            SELECT po.*, p.material_code, p.replenishment_lead_time
            FROM purchase_orders po
            JOIN products p ON po.product_id = p.id
            WHERE po.status = 'SENT'
        `);

        if (!poRes.success) throw new Error(poRes.error);
        const orders = poRes.rows || [];

        for (const po of orders) {
            console.log(`\n📦 Processing PO #${po.id.substring(0, 8)} for ${po.material_code}...`);

            // 2. Check Aggregator Stock
            const invRes = await runQuery(`
                SELECT current_stock, aggregator_stock, warehouse_id 
                FROM inventory 
                WHERE product_id = '${po.product_id}' 
                AND warehouse_id = '${po.requesting_entity_id}'
            `);

            const inv = invRes.rows?.[0];
            if (!inv) {
                console.error(`❌ Inventory record not found for PO ${po.id}`);
                continue;
            }

            const aggStock = parseFloat(inv.aggregator_stock);
            const ordQty = parseFloat(po.ordered_quantity);
            const leadTime = parseInt(po.replenishment_lead_time || "7");

            if (aggStock >= ordQty) {
                // CASE 1: HUB FULFILLMENT
                console.log(`✅ Hub has stock. Committing Fast Delivery.`);
                const deliveryDate = new Date();
                deliveryDate.setDate(deliveryDate.getDate() + 2); // 2-day hub delivery

                await runQuery(`
                    UPDATE purchase_orders 
                    SET status = 'SHIPPED', 
                        vendor_status = 'IN_TRANSIT',
                        ship_date = NOW(),
                        expected_delivery_date = '${deliveryDate.toISOString()}',
                        tracking_number = 'TRACK-HUB-${Math.floor(Math.random() * 10000)}'
                    WHERE id = '${po.id}'
                `);

                // Update site in-transit and decrement hub stock
                await runQuery(`
                    UPDATE inventory 
                    SET in_transit_stock = COALESCE(in_transit_stock, 0) + ${ordQty},
                        aggregator_stock = aggregator_stock - ${ordQty}
                    WHERE product_id = '${po.product_id}' AND warehouse_id = '${inv.warehouse_id}'
                `);

                console.log(`🚚 Shipped. Expected: ${deliveryDate.toDateString()}`);
            } else {
                // CASE 2: BACK-TO-BACK SOURCING
                console.log(`⚠️ Hub Stock Low. Triggering B2B Sourcing with Lead Time.`);
                const deliveryDate = new Date();
                deliveryDate.setDate(deliveryDate.getDate() + leadTime + 3); // Lead Time + 3 days buffer

                await runQuery(`
                    UPDATE purchase_orders 
                    SET status = 'BACK_ORDER', 
                        vendor_status = 'B2B_SOURCING',
                        expected_delivery_date = '${deliveryDate.toISOString()}',
                        tracking_number = 'B2B-CASCADE-${Math.floor(Math.random() * 10000)}'
                    WHERE id = '${po.id}'
                `);

                console.log(`🔄 B2B Initiated. Committed Date: ${deliveryDate.toDateString()}`);
            }
        }

        console.log("\n🏁 Aggregator Fulfillment Engine Cycle Complete.");

    } catch (error) {
        console.error("Fulfillment Error:", error);
    }
}

processFulfillment();

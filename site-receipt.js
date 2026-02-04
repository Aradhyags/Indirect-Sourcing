const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const response = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await response.json();
}

async function processReceipt() {
    console.log("🚚 Starting Site Reception (Goods Receipt) Engine...");

    try {
        // 1. Fetch SHIPPED orders
        const poRes = await runQuery(`
            SELECT po.*, p.material_code 
            FROM purchase_orders po
            JOIN products p ON po.product_id = p.id
            WHERE po.status = 'SHIPPED'
        `);

        if (!poRes.success) throw new Error(poRes.error);
        const orders = poRes.rows || [];

        if (orders.length === 0) {
            console.log("No shipped orders found for receipt.");
            return;
        }

        for (const po of orders) {
            console.log(`\n📦 Receiving PO #${po.id.substring(0, 8)} for ${po.material_code}...`);

            const ordQty = parseFloat(po.ordered_quantity);

            // 2. Update status to RECEIVED
            await runQuery(`
                UPDATE purchase_orders 
                SET status = 'RECEIVED', 
                    vendor_status = 'DELIVERED'
                WHERE id = '${po.id}'
            `);

            // 3. Update Site Inventory: Transfer from In-Transit to Current Stock
            await runQuery(`
                UPDATE inventory 
                SET current_stock = COALESCE(current_stock, 0) + ${ordQty},
                    in_transit_stock = GREATEST(0, COALESCE(in_transit_stock, 0) - ${ordQty})
                WHERE product_id = '${po.product_id}' AND warehouse_id = '${po.requesting_entity_id}'
            `);

            console.log(`✅ Goods Receipt complete. Stock updated at site.`);
        }

        console.log("\n🏁 Site Reception Cycle Complete.");

    } catch (error) {
        console.error("Receipt Error:", error);
    }
}

processReceipt();

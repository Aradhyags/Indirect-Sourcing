const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

const MASTER_ID = '167df7a8-b8fc-4482-9f8f-33f2618d9e1b';
const DUPLICATES = ['a85e91ed-33f4-4256-b6dd-ab19ca3eb132', 'a1c7abd2-3c85-4079-a590-641c9aef0852'];

async function cleanup() {
    console.log("🧹 Starting Data Cleanup (Entity Merge)...");

    try {
        // 1. Fix Master Entity details
        console.log("Fixing Master Entity metadata...");
        await runQuery(`UPDATE entities SET city_region = 'Bangalore', name = 'Bangalore Plant' WHERE id = '${MASTER_ID}'`);

        for (const dupId of DUPLICATES) {
            console.log(`\nMerging Duplicate ID: ${dupId}...`);

            // 2. Update Purchase Orders
            console.log("- Migrating Purchase Orders...");
            await runQuery(`UPDATE purchase_orders SET requesting_entity_id = '${MASTER_ID}' WHERE requesting_entity_id = '${dupId}'`);
            await runQuery(`UPDATE purchase_orders SET warehouse_id = '${MASTER_ID}' WHERE warehouse_id = '${dupId}'`);

            // 3. Merge Inventory (Safe Aggregate)
            console.log("- Merging Inventory stock...");
            // We'll use a transaction logic:
            // a. Update Master with summed values from Duplicate
            // b. Delete Duplicate records

            const invToMerge = await runQuery(`SELECT * FROM inventory WHERE warehouse_id = '${dupId}'`);
            const items = invToMerge.rows || [];

            for (const item of items) {
                // Check if Master already has this product
                const masterCheck = await runQuery(`SELECT id FROM inventory WHERE warehouse_id = '${MASTER_ID}' AND product_id = '${item.product_id}'`);

                if (masterCheck.rows?.length > 0) {
                    console.log(`  - Adding stock for product ${item.product_id}...`);
                    await runQuery(`
                        UPDATE inventory 
                        SET current_stock = COALESCE(current_stock, 0) + ${item.current_stock || 0},
                            aggregator_stock = COALESCE(aggregator_stock, 0) + ${item.aggregator_stock || 0},
                            in_transit_stock = COALESCE(in_transit_stock, 0) + ${item.in_transit_stock || 0},
                            rop_level_1 = COALESCE(rop_level_1, ${item.rop_level_1 ?? 'NULL'}),
                            rop_level_2 = COALESCE(rop_level_2, ${item.rop_level_2 ?? 'NULL'})
                        WHERE warehouse_id = '${MASTER_ID}' AND product_id = '${item.product_id}'
                    `);
                    await runQuery(`DELETE FROM inventory WHERE id = '${item.id}'`);
                } else {
                    console.log(`  - Reassigning unique product ${item.product_id}...`);
                    await runQuery(`UPDATE inventory SET warehouse_id = '${MASTER_ID}' WHERE id = '${item.id}'`);
                }
            }

            // 4. Delete Duplicate Entity
            console.log("- Deleting duplicate entity record...");
            await runQuery(`DELETE FROM entities WHERE id = '${dupId}'`);
        }

        console.log("\n✅ Cleanup Complete. Bangalore Plant successfully merged.");

    } catch (error) {
        console.error("Cleanup Failed:", error);
    }
}

cleanup();

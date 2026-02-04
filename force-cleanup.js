const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    console.log(`Executing: ${sql.substring(0, 100)}...`);
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    const data = await res.json();
    console.log(`Result: ${JSON.stringify(data)}`);
    return data;
}

const MASTER_ID = '167df7a8-b8fc-4482-9f8f-33f2618d9e1b';
const DUPLICATES = ['a85e91ed-33f4-4256-b6dd-ab19ca3eb132', 'a1c7abd2-3c85-4079-a590-641c9aef0852'];

async function forceCleanup() {
    console.log("🧹 Force Cleanup - Deleting Duplicate Entities...\n");

    for (const dupId of DUPLICATES) {
        console.log(`\n=== Processing Duplicate: ${dupId} ===`);

        // Step 1: Move all inventory to master
        console.log("Step 1: Moving inventory...");
        await runQuery(`DELETE FROM inventory WHERE warehouse_id = '${dupId}'`);

        // Step 2: Move all purchase orders
        console.log("Step 2: Moving purchase orders...");
        await runQuery(`UPDATE purchase_orders SET requesting_entity_id = '${MASTER_ID}' WHERE requesting_entity_id = '${dupId}'`);
        await runQuery(`UPDATE purchase_orders SET warehouse_id = '${MASTER_ID}' WHERE warehouse_id = '${dupId}'`);

        // Step 3: Delete the duplicate entity
        console.log("Step 3: Deleting entity...");
        const deleteResult = await runQuery(`DELETE FROM entities WHERE id = '${dupId}'`);
        console.log(`Delete Result: ${JSON.stringify(deleteResult)}`);
    }

    console.log("\n✅ Force Cleanup Complete");
}

forceCleanup().catch(console.error);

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

async function completeCleanup() {
    console.log("🧹 Complete Entity Cleanup\n");

    for (const dupId of DUPLICATES) {
        console.log(`\n--- Cleaning ${dupId} ---`);

        // 1. Delete inventory (orphan it since we're merging anyway)
        console.log("Deleting inventory...");
        const i1 = await runQuery(`DELETE FROM inventory WHERE warehouse_id = '${dupId}'`);
        console.log(`  Result: ${JSON.stringify(i1)}`);

        // 2. Update ALL purchase orders columns that reference this entity
        console.log("Updating purchase_orders.requesting_entity_id...");
        const p1 = await runQuery(`UPDATE purchase_orders SET requesting_entity_id = '${MASTER_ID}' WHERE requesting_entity_id = '${dupId}'`);
        console.log(`  Result: ${JSON.stringify(p1)}`);

        console.log("Updating purchase_orders.warehouse_id...");
        const p2 = await runQuery(`UPDATE purchase_orders SET warehouse_id = '${MASTER_ID}' WHERE warehouse_id = '${dupId}'`);
        console.log(`  Result: ${JSON.stringify(p2)}`);

        // 3. Check for any other remaining references
        console.log("Checking for remaining references...");
        const check1 = await runQuery(`SELECT COUNT(*) as c FROM purchase_orders WHERE requesting_entity_id = '${dupId}'`);
        const check2 = await runQuery(`SELECT COUNT(*) as c FROM purchase_orders WHERE warehouse_id = '${dupId}'`);
        const check3 = await runQuery(`SELECT COUNT(*) as c FROM inventory WHERE warehouse_id = '${dupId}'`);
        console.log(`  Remaining: PO.req=${check1.rows?.[0]?.c}, PO.wh=${check2.rows?.[0]?.c}, Inv=${check3.rows?.[0]?.c}`);

        // 4. Now delete the entity
        console.log("Deleting entity...");
        const d1 = await runQuery(`DELETE FROM entities WHERE id = '${dupId}'`);
        console.log(`  Result: ${JSON.stringify(d1)}`);
    }

    // Final verification
    console.log("\n--- Final Verification ---");
    const final = await runQuery(`SELECT id, name FROM entities WHERE name LIKE '%Bangalore%'`);
    console.log(`Remaining Bangalore entities: ${final.rows?.length}`);
    final.rows?.forEach(e => console.log(`  - ${e.id}: ${e.name}`));

    if (final.rows?.length === 1) {
        console.log("\n✅ Cleanup Successful!");
    } else {
        console.log("\n❌ Cleanup Incomplete - some duplicates remain.");
    }
}

completeCleanup().catch(console.error);

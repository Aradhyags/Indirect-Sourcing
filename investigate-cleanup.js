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
    console.log("🔍 Investigating References to Duplicate Entities...\n");

    for (const dupId of DUPLICATES) {
        console.log(`\n=== Checking: ${dupId} ===`);

        // Check inventory
        const inv = await runQuery(`SELECT COUNT(*) as count FROM inventory WHERE warehouse_id = '${dupId}'`);
        console.log(`Inventory records: ${inv.rows?.[0]?.count || 0}`);

        // Check purchase orders (requesting_entity_id)
        const po1 = await runQuery(`SELECT COUNT(*) as count FROM purchase_orders WHERE requesting_entity_id = '${dupId}'`);
        console.log(`POs (requesting_entity): ${po1.rows?.[0]?.count || 0}`);

        // Check purchase orders (warehouse_id)
        const po2 = await runQuery(`SELECT COUNT(*) as count FROM purchase_orders WHERE warehouse_id = '${dupId}'`);
        console.log(`POs (warehouse_id): ${po2.rows?.[0]?.count || 0}`);

        // Check any other foreign keys by looking at information schema
        const fks = await runQuery(`
            SELECT tc.table_name, kcu.column_name
            FROM information_schema.table_constraints AS tc
            JOIN information_schema.key_column_usage AS kcu ON tc.constraint_name = kcu.constraint_name
            JOIN information_schema.constraint_column_usage AS ccu ON ccu.constraint_name = tc.constraint_name
            WHERE tc.constraint_type = 'FOREIGN KEY' AND ccu.table_name = 'entities'
        `);
        console.log(`Tables referencing entities: ${JSON.stringify(fks.rows)}`);
    }

    console.log("\n--- Performing Cleanup ---");

    for (const dupId of DUPLICATES) {
        console.log(`\nCleaning: ${dupId}`);

        // Delete inventory
        const delInv = await runQuery(`DELETE FROM inventory WHERE warehouse_id = '${dupId}'`);
        console.log(`Deleted inventory: ${JSON.stringify(delInv)}`);

        // Update POs (requesting_entity_id)
        const updPo1 = await runQuery(`UPDATE purchase_orders SET requesting_entity_id = '${MASTER_ID}' WHERE requesting_entity_id = '${dupId}'`);
        console.log(`Updated POs (requesting): ${JSON.stringify(updPo1)}`);

        // Update POs (warehouse_id)
        const updPo2 = await runQuery(`UPDATE purchase_orders SET warehouse_id = '${MASTER_ID}' WHERE warehouse_id = '${dupId}'`);
        console.log(`Updated POs (warehouse): ${JSON.stringify(updPo2)}`);

        // Now delete the entity
        const delEnt = await runQuery(`DELETE FROM entities WHERE id = '${dupId}'`);
        console.log(`Deleted entity: ${JSON.stringify(delEnt)}`);
    }

    // Verify
    console.log("\n--- Verification ---");
    const remaining = await runQuery(`SELECT id, name FROM entities WHERE name LIKE '%Bangalore%'`);
    console.log(`Remaining Bangalore entities: ${JSON.stringify(remaining.rows)}`);
}

cleanup().catch(console.error);

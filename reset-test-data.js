const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function resetAndTest() {
    console.log("🧹 Resetting Test Data...\n");

    // 1. Delete all existing purchase orders
    console.log("Deleting existing purchase orders...");
    const delRes = await runQuery("DELETE FROM purchase_orders");
    console.log(`  Result: ${JSON.stringify(delRes)}`);

    // 2. Set some inventory below ROP to trigger PRs
    console.log("\nSetting test inventory levels...");

    // Set ABC-MAT-002 at Bangalore Plant below ROP1 (100) to trigger a PR
    await runQuery(`
        UPDATE inventory 
        SET current_stock = 50 
        WHERE product_id = (SELECT id FROM products WHERE material_code = 'ABC-MAT-002' LIMIT 1)
        AND warehouse_id = (SELECT id FROM entities WHERE name = 'Bangalore Plant' LIMIT 1)
    `);
    console.log("  Set ABC-MAT-002 @ Bangalore Plant: Stock=50 (below ROP1=100)");

    // Set ABC-MAT-004 at Chennai Plant below ROP2 (400) - critical level
    await runQuery(`
        UPDATE inventory 
        SET current_stock = 20 
        WHERE product_id = (SELECT id FROM products WHERE material_code = 'ABC-MAT-004' LIMIT 1)
        AND warehouse_id = (SELECT id FROM entities WHERE name = 'Chennai Plant' LIMIT 1)
    `);
    console.log("  Set ABC-MAT-004 @ Chennai Plant: Stock=20 (below ROP2=400)");

    console.log("\n✅ Test data reset complete. Now run sourcing-ai.js to trigger PRs.");
}

resetAndTest().catch(console.error);

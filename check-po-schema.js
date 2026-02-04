const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function checkSchema() {
    console.log("=== PURCHASE_ORDERS COLUMNS ===");
    const po = await runQuery("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'purchase_orders' ORDER BY ordinal_position");
    po.rows.forEach(r => console.log(`  ${r.column_name}: ${r.data_type}`));

    console.log("\n=== INVENTORY COLUMNS ===");
    const inv = await runQuery("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'inventory' ORDER BY ordinal_position");
    inv.rows.forEach(r => console.log(`  ${r.column_name}: ${r.data_type}`));
}

checkSchema().catch(console.error);

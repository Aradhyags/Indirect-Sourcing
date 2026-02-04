const BASE_URL = "http://localhost:3000";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function checkOrders() {
    console.log("=== PURCHASE_ORDERS SCHEMA ===");
    const schema = await runQuery(`
        SELECT column_name FROM information_schema.columns 
        WHERE table_name = 'purchase_orders'
        ORDER BY ordinal_position
    `);
    console.log("Columns:", schema.data?.map(r => r.column_name).join(', '));

    console.log("\n=== ALL PURCHASE ORDERS ===");
    const po = await runQuery(`SELECT * FROM purchase_orders ORDER BY created_at DESC LIMIT 10`);
    console.log(JSON.stringify(po, null, 2));
}

checkOrders().catch(console.error);

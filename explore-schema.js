const BASE_URL = "http://localhost:3000";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function explore() {
    // Get all tables
    console.log("=== ALL TABLES ===");
    const tables = await runQuery("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name");
    console.log(tables.rows?.map(r => r.table_name) || tables);

    // Check purchase_orders columns
    console.log("\n=== PURCHASE_ORDERS COLUMNS ===");
    const poCols = await runQuery("SELECT column_name FROM information_schema.columns WHERE table_name = 'purchase_orders' ORDER BY ordinal_position");
    console.log(poCols.rows?.map(r => r.column_name) || poCols);

    // Check if contracts table exists
    console.log("\n=== CONTRACTS ===");
    const contracts = await runQuery("SELECT * FROM contracts LIMIT 2");
    console.log(contracts.rows || contracts);

    // Check inventory-related tables
    console.log("\n=== INVENTORY TABLES ===");
    const invTables = await runQuery("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name LIKE '%inv%' OR table_name LIKE '%stock%' OR table_name LIKE '%receipt%'");
    console.log(invTables.rows?.map(r => r.table_name) || "No inventory tables");
}

explore().catch(console.error);

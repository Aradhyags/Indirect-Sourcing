const BASE_URL = "http://localhost:3000";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function checkTables() {
    console.log("=== ALL TABLES ===");
    const tables = await runQuery("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'");
    console.log(tables.data?.map(t => t.table_name).join('\n'));

    console.log("\n=== MATERIAL_VENDOR_MAPPING ===");
    const mvm = await runQuery("SELECT * FROM material_vendor_mapping LIMIT 3");
    console.log(JSON.stringify(mvm, null, 2));
}

checkTables().catch(console.error);

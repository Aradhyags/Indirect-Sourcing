const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function debug() {
    console.log("🔍 Debugging Database...\n");

    // Check existing org
    const orgs = await runQuery("SELECT * FROM organizations LIMIT 1");
    console.log("Orgs:", orgs);

    // Check suppliers table structure
    const supCols = await runQuery("SELECT column_name FROM information_schema.columns WHERE table_name = 'suppliers'");
    console.log("\nSupplier columns:", supCols.rows);

    // Try a simple insert
    console.log("\nTrying simple supplier insert...");
    const testInsert = await runQuery(`INSERT INTO suppliers (id, name, email) VALUES (gen_random_uuid(), 'Test Supplier', 'test@test.com') RETURNING id`);
    console.log("Result:", testInsert);
}

debug().catch(console.error);

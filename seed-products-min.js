const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function seedProducts() {
    console.log("📦 Seeding Products (Direct)...\n");

    // Get IDs
    const orgRes = await runQuery("SELECT id FROM organizations LIMIT 1");
    const orgId = orgRes.rows?.[0]?.id;
    console.log("Org ID:", orgId);

    const supRes = await runQuery("SELECT id FROM suppliers LIMIT 1");
    const supId = supRes.rows?.[0]?.id;
    console.log("Supplier ID:", supId);

    // Check all columns and their requirements
    const cols = await runQuery("SELECT column_name, is_nullable, data_type FROM information_schema.columns WHERE table_name = 'products'");
    console.log("\nColumns requiring values:");
    cols.rows?.filter(c => c.is_nullable === 'NO').forEach(c => console.log(`  ${c.column_name} (${c.data_type})`));

    // Try minimal insert first
    console.log("\nTrying minimal insert (only required fields)...");
    const minRes = await runQuery(`
        INSERT INTO products (id, material_code)
        VALUES (gen_random_uuid(), 'MIN-TEST')
        RETURNING id
    `);
    console.log("Min Result:", minRes);

    // If that works, try adding org_id
    if (minRes.success) {
        console.log("\nAdding org_id...");
        const orgInsert = await runQuery(`
            INSERT INTO products (id, org_id, material_code, description, category, base_price)
            VALUES (gen_random_uuid(), '${orgId}', 'ORG-TEST', 'Test with Org', 'PPE', 100)
            RETURNING id
        `);
        console.log("Org Result:", orgInsert);
    }
}

seedProducts().catch(console.error);

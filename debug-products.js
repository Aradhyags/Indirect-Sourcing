const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function debugProducts() {
    console.log("🔍 Debugging Product Inserts...\n");

    // Get IDs
    const orgRes = await runQuery("SELECT id FROM organizations LIMIT 1");
    const orgId = orgRes.rows?.[0]?.id;
    console.log("Org ID:", orgId);

    const supRes = await runQuery("SELECT id FROM suppliers LIMIT 1");
    const supId = supRes.rows?.[0]?.id;
    console.log("Supplier ID:", supId);

    // Check products table columns
    const prodCols = await runQuery("SELECT column_name, is_nullable FROM information_schema.columns WHERE table_name = 'products' ORDER BY ordinal_position");
    console.log("\nProduct columns:");
    prodCols.rows?.forEach(c => console.log(`  ${c.column_name}: nullable=${c.is_nullable}`));

    // Try insert with full error
    console.log("\nTrying product insert...");
    const insertSql = `
        INSERT INTO products (id, org_id, material_code, description, category, base_price, reorder_point, preferred_supplier_id, replenishment_lead_time)
        VALUES (gen_random_uuid(), '${orgId}', 'TEST-001', 'Test Product', 'PPE', 100, 50, '${supId}', 7)
        RETURNING id
    `;
    console.log("SQL:", insertSql);
    const insertRes = await runQuery(insertSql);
    console.log("Result:", JSON.stringify(insertRes, null, 2));
}

debugProducts().catch(console.error);

const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    const data = await res.json();
    if (!data.success) console.log("SQL Error:", data.error);
    return data;
}

async function seedMasterData() {
    console.log("🌱 Seeding Master Data...\n");

    // === 1. ORGANIZATION ===
    console.log("1. Creating Organization...");
    const orgRes = await runQuery(`
        INSERT INTO organizations (id, name, tax_id, billing_address)
        VALUES (gen_random_uuid(), 'Aradhya Manufacturing', 'GST29AAAAA0000A1Z5', '123 Industrial Area, Bangalore 560100')
        RETURNING id
    `);
    const orgId = orgRes.rows?.[0]?.id;
    if (!orgId) {
        console.log("Failed to create org, checking existing...");
        const existOrg = await runQuery("SELECT id FROM organizations WHERE name = 'Aradhya Manufacturing'");
        if (existOrg.rows?.[0]?.id) {
            console.log("Org already exists:", existOrg.rows[0].id);
            return existOrg.rows[0].id;
        }
        return null;
    }
    console.log("   ✅ Aradhya Manufacturing (ID: " + orgId + ")");

    // === 2. SUPPLIERS ===
    console.log("\n2. Creating Suppliers...");
    const supRes1 = await runQuery(`INSERT INTO suppliers (id, name, email) VALUES (gen_random_uuid(), 'Industrial Supplies Ltd', 'orders@industrialsupplies.com') RETURNING id`);
    const supRes2 = await runQuery(`INSERT INTO suppliers (id, name, email) VALUES (gen_random_uuid(), 'SafetyFirst Corp', 'sales@safetyfirst.com') RETURNING id`);
    const supRes3 = await runQuery(`INSERT INTO suppliers (id, name, email) VALUES (gen_random_uuid(), 'MRO Solutions Pvt Ltd', 'procurement@mrosolutions.in') RETURNING id`);
    const sup1 = supRes1.rows?.[0]?.id;
    const sup2 = supRes2.rows?.[0]?.id;
    const sup3 = supRes3.rows?.[0]?.id;
    console.log("   ✅ Industrial Supplies Ltd");
    console.log("   ✅ SafetyFirst Corp");
    console.log("   ✅ MRO Solutions Pvt Ltd");

    // === 3. ENTITIES ===
    console.log("\n3. Creating Entities...");
    const ent1Res = await runQuery(`INSERT INTO entities (id, org_id, name, entity_code, type, city_region) VALUES (gen_random_uuid(), '${orgId}', 'Bangalore Plant', 'BLR-001', 'PLANT', 'Bangalore') RETURNING id`);
    const ent2Res = await runQuery(`INSERT INTO entities (id, org_id, name, entity_code, type, city_region) VALUES (gen_random_uuid(), '${orgId}', 'Chennai Plant', 'CHE-001', 'PLANT', 'Chennai') RETURNING id`);
    const ent3Res = await runQuery(`INSERT INTO entities (id, org_id, name, entity_code, type, city_region) VALUES (gen_random_uuid(), '${orgId}', 'Mumbai Central WH', 'MUM-WH', 'WAREHOUSE', 'Mumbai') RETURNING id`);
    const ent1 = ent1Res.rows?.[0]?.id;
    const ent2 = ent2Res.rows?.[0]?.id;
    const ent3 = ent3Res.rows?.[0]?.id;
    console.log("   ✅ Bangalore Plant");
    console.log("   ✅ Chennai Plant");
    console.log("   ✅ Mumbai Central WH");

    // === 4. PRODUCTS ===
    console.log("\n4. Creating Products...");
    const prd1Res = await runQuery(`INSERT INTO products (id, org_id, material_code, description, category, base_price, reorder_point, preferred_supplier_id, replenishment_lead_time) VALUES (gen_random_uuid(), '${orgId}', 'PPE-GLV-001', 'Nitrile Safety Gloves', 'PPE', 150, 100, '${sup2}', 7) RETURNING id`);
    const prd2Res = await runQuery(`INSERT INTO products (id, org_id, material_code, description, category, base_price, reorder_point, preferred_supplier_id, replenishment_lead_time) VALUES (gen_random_uuid(), '${orgId}', 'MRO-LUB-001', 'Industrial Lubricant W-40', 'MRO', 450, 50, '${sup3}', 5) RETURNING id`);
    const prd3Res = await runQuery(`INSERT INTO products (id, org_id, material_code, description, category, base_price, reorder_point, preferred_supplier_id, replenishment_lead_time) VALUES (gen_random_uuid(), '${orgId}', 'CON-CLN-001', 'Industrial Cleaning Cloth', 'Consumables', 25, 200, '${sup1}', 3) RETURNING id`);
    const prd4Res = await runQuery(`INSERT INTO products (id, org_id, material_code, description, category, base_price, reorder_point, preferred_supplier_id, replenishment_lead_time) VALUES (gen_random_uuid(), '${orgId}', 'PPE-HLM-001', 'Safety Helmet Yellow', 'PPE', 350, 50, '${sup2}', 7) RETURNING id`);
    const prd5Res = await runQuery(`INSERT INTO products (id, org_id, material_code, description, category, base_price, reorder_point, preferred_supplier_id, replenishment_lead_time) VALUES (gen_random_uuid(), '${orgId}', 'MRO-BRG-001', 'Ball Bearing 6205', 'MRO', 280, 100, '${sup3}', 10) RETURNING id`);
    const prd1 = prd1Res.rows?.[0]?.id;
    const prd2 = prd2Res.rows?.[0]?.id;
    const prd3 = prd3Res.rows?.[0]?.id;
    const prd4 = prd4Res.rows?.[0]?.id;
    const prd5 = prd5Res.rows?.[0]?.id;
    console.log("   ✅ PPE-GLV-001: Nitrile Safety Gloves");
    console.log("   ✅ MRO-LUB-001: Industrial Lubricant W-40");
    console.log("   ✅ CON-CLN-001: Industrial Cleaning Cloth");
    console.log("   ✅ PPE-HLM-001: Safety Helmet Yellow");
    console.log("   ✅ MRO-BRG-001: Ball Bearing 6205");

    // === 5. CATEGORY OWNERS ===
    console.log("\n5. Creating Category Owners...");
    await runQuery(`INSERT INTO category_owners (category, owner_name, owner_email) VALUES ('PPE', 'Rajesh Kumar', 'rajesh@aradhyags.com')`);
    await runQuery(`INSERT INTO category_owners (category, owner_name, owner_email) VALUES ('MRO', 'Suresh Singh', 'suresh@aradhyags.com')`);
    await runQuery(`INSERT INTO category_owners (category, owner_name, owner_email) VALUES ('Consumables', 'Meera Patel', 'meera@aradhyags.com')`);
    console.log("   ✅ PPE: Rajesh Kumar");
    console.log("   ✅ MRO: Suresh Singh");
    console.log("   ✅ Consumables: Meera Patel");

    // === 6. INVENTORY (with some below ROP) ===
    console.log("\n6. Creating Inventory (with low stock for testing)...");
    await runQuery(`INSERT INTO inventory (id, warehouse_id, product_id, current_stock, rop_level_1, rop_level_2) VALUES (gen_random_uuid(), '${ent1}', '${prd1}', 50, 100, 40)`);  // Below ROP
    await runQuery(`INSERT INTO inventory (id, warehouse_id, product_id, current_stock, rop_level_1, rop_level_2) VALUES (gen_random_uuid(), '${ent1}', '${prd2}', 80, 50, 20)`);
    await runQuery(`INSERT INTO inventory (id, warehouse_id, product_id, current_stock, rop_level_1, rop_level_2) VALUES (gen_random_uuid(), '${ent1}', '${prd3}', 100, 200, 80)`); // Below ROP
    await runQuery(`INSERT INTO inventory (id, warehouse_id, product_id, current_stock, rop_level_1, rop_level_2) VALUES (gen_random_uuid(), '${ent2}', '${prd4}', 30, 50, 20)`);  // Below ROP
    await runQuery(`INSERT INTO inventory (id, warehouse_id, product_id, current_stock, rop_level_1, rop_level_2) VALUES (gen_random_uuid(), '${ent2}', '${prd5}', 150, 100, 40)`);
    await runQuery(`INSERT INTO inventory (id, warehouse_id, product_id, current_stock, rop_level_1, rop_level_2) VALUES (gen_random_uuid(), '${ent3}', '${prd1}', 500, 200, 80)`);
    await runQuery(`INSERT INTO inventory (id, warehouse_id, product_id, current_stock, rop_level_1, rop_level_2) VALUES (gen_random_uuid(), '${ent3}', '${prd2}', 300, 100, 40)`);
    console.log("   ⚠️ Bangalore: PPE-GLV-001 (50/100) - Below ROP");
    console.log("   ⚠️ Bangalore: CON-CLN-001 (100/200) - Below ROP");
    console.log("   ⚠️ Chennai: PPE-HLM-001 (30/50) - Below ROP");
    console.log("   ✅ Other inventory OK");

    console.log("\n🏁 Master Data Seeding Complete!");
    console.log("\n💡 Run 'node sourcing-ai.js' to trigger PRs!");

    return orgId;
}

seedMasterData().catch(console.error);

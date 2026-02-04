const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function fixSeeding() {
    console.log("🔧 Fixing Products and Inventory...\n");

    // Get existing IDs
    const orgRes = await runQuery("SELECT id FROM organizations LIMIT 1");
    const orgId = orgRes.rows?.[0]?.id;
    console.log("Org ID:", orgId);

    const supRes = await runQuery("SELECT id, name FROM suppliers");
    console.log("Suppliers:", supRes.rows);
    const sup1 = supRes.rows?.find(s => s.name.includes("Industrial"))?.id;
    const sup2 = supRes.rows?.find(s => s.name.includes("Safety"))?.id;
    const sup3 = supRes.rows?.find(s => s.name.includes("MRO"))?.id;

    const entRes = await runQuery("SELECT id, name FROM entities");
    console.log("Entities:", entRes.rows);
    const ent1 = entRes.rows?.find(e => e.name.includes("Bangalore"))?.id;
    const ent2 = entRes.rows?.find(e => e.name.includes("Chennai"))?.id;
    const ent3 = entRes.rows?.find(e => e.name.includes("Mumbai"))?.id;

    if (!orgId || !sup1 || !ent1) {
        console.log("Missing required IDs!");
        return;
    }

    // === PRODUCTS ===
    console.log("\n📦 Seeding Products...");
    const prds = [
        { code: "PPE-GLV-001", name: "Nitrile Safety Gloves", cat: "PPE", price: 150, rop: 100, lead: 7, sup: sup2 },
        { code: "MRO-LUB-001", name: "Industrial Lubricant W-40", cat: "MRO", price: 450, rop: 50, lead: 5, sup: sup3 },
        { code: "CON-CLN-001", name: "Industrial Cleaning Cloth", cat: "Consumables", price: 25, rop: 200, lead: 3, sup: sup1 },
        { code: "PPE-HLM-001", name: "Safety Helmet Yellow", cat: "PPE", price: 350, rop: 50, lead: 7, sup: sup2 },
        { code: "MRO-BRG-001", name: "Ball Bearing 6205", cat: "MRO", price: 280, rop: 100, lead: 10, sup: sup3 }
    ];

    const prdIds = [];
    for (const p of prds) {
        const res = await runQuery(`
            INSERT INTO products (id, org_id, material_code, description, category, base_price, reorder_point, preferred_supplier_id, replenishment_lead_time)
            VALUES (gen_random_uuid(), '${orgId}', '${p.code}', '${p.name}', '${p.cat}', ${p.price}, ${p.rop}, '${p.sup}', ${p.lead})
            RETURNING id
        `);
        prdIds.push({ code: p.code, id: res.rows?.[0]?.id });
        console.log(`   ✅ ${p.code}: ${res.rows?.[0]?.id ? 'Created' : 'Failed'}`);
    }

    // === CATEGORY OWNERS ===
    console.log("\n👔 Seeding Category Owners...");
    await runQuery(`DELETE FROM category_owners`);
    await runQuery(`INSERT INTO category_owners (category, owner_name, owner_email) VALUES ('PPE', 'Rajesh Kumar', 'rajesh@aradhyags.com')`);
    await runQuery(`INSERT INTO category_owners (category, owner_name, owner_email) VALUES ('MRO', 'Suresh Singh', 'suresh@aradhyags.com')`);
    await runQuery(`INSERT INTO category_owners (category, owner_name, owner_email) VALUES ('Consumables', 'Meera Patel', 'meera@aradhyags.com')`);
    console.log("   ✅ Category owners added");

    // === INVENTORY ===
    console.log("\n📊 Seeding Inventory...");
    const prd1 = prdIds.find(p => p.code === "PPE-GLV-001")?.id;
    const prd2 = prdIds.find(p => p.code === "MRO-LUB-001")?.id;
    const prd3 = prdIds.find(p => p.code === "CON-CLN-001")?.id;
    const prd4 = prdIds.find(p => p.code === "PPE-HLM-001")?.id;
    const prd5 = prdIds.find(p => p.code === "MRO-BRG-001")?.id;

    const invs = [
        { ent: ent1, prd: prd1, stock: 50, rop1: 100, rop2: 40 },  // Below ROP
        { ent: ent1, prd: prd2, stock: 80, rop1: 50, rop2: 20 },
        { ent: ent1, prd: prd3, stock: 100, rop1: 200, rop2: 80 }, // Below ROP
        { ent: ent2, prd: prd4, stock: 30, rop1: 50, rop2: 20 },   // Below ROP
        { ent: ent2, prd: prd5, stock: 150, rop1: 100, rop2: 40 },
        { ent: ent3, prd: prd1, stock: 500, rop1: 200, rop2: 80 },
        { ent: ent3, prd: prd2, stock: 300, rop1: 100, rop2: 40 }
    ];

    for (const inv of invs) {
        await runQuery(`
            INSERT INTO inventory (id, warehouse_id, product_id, current_stock, rop_level_1, rop_level_2)
            VALUES (gen_random_uuid(), '${inv.ent}', '${inv.prd}', ${inv.stock}, ${inv.rop1}, ${inv.rop2})
        `);
        const status = inv.stock <= inv.rop1 ? "⚠️" : "✅";
        console.log(`   ${status} Stock: ${inv.stock}/${inv.rop1}`);
    }

    console.log("\n🏁 Fix Complete! Run verify-seed.js to check.");
}

fixSeeding().catch(console.error);

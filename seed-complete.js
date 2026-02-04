const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function seedAll() {
    console.log("📦 Complete Seeding with UOM...\n");

    // Get IDs
    const orgRes = await runQuery("SELECT id FROM organizations LIMIT 1");
    const orgId = orgRes.rows?.[0]?.id;

    const supRes = await runQuery("SELECT id, name FROM suppliers");
    const sup1 = supRes.rows?.[0]?.id;
    const sup2 = supRes.rows?.[1]?.id;
    const sup3 = supRes.rows?.[2]?.id;

    const entRes = await runQuery("SELECT id, name FROM entities");
    const ent1 = entRes.rows?.find(e => e.name.includes("Bangalore"))?.id;
    const ent2 = entRes.rows?.find(e => e.name.includes("Chennai"))?.id;
    const ent3 = entRes.rows?.find(e => e.name.includes("Mumbai"))?.id;

    console.log("Org:", orgId);
    console.log("Suppliers:", sup1, sup2, sup3);
    console.log("Entities:", ent1, ent2, ent3);

    // === PRODUCTS with UOM ===
    console.log("\n📦 Products...");
    const products = [
        { code: "PPE-GLV-001", desc: "Nitrile Safety Gloves", uom: "PAIR", cat: "PPE", price: 150, rop: 100, lead: 7, sup: sup2 || sup1 },
        { code: "MRO-LUB-001", desc: "Industrial Lubricant W-40", uom: "LITER", cat: "MRO", price: 450, rop: 50, lead: 5, sup: sup3 || sup1 },
        { code: "CON-CLN-001", desc: "Industrial Cleaning Cloth", uom: "PACK", cat: "Consumables", price: 25, rop: 200, lead: 3, sup: sup1 },
        { code: "PPE-HLM-001", desc: "Safety Helmet Yellow", uom: "EACH", cat: "PPE", price: 350, rop: 50, lead: 7, sup: sup2 || sup1 },
        { code: "MRO-BRG-001", desc: "Ball Bearing 6205", uom: "EACH", cat: "MRO", price: 280, rop: 100, lead: 10, sup: sup3 || sup1 }
    ];

    const prdIds = {};
    for (const p of products) {
        const res = await runQuery(`
            INSERT INTO products (id, org_id, material_code, description, uom, category, base_price, reorder_point, preferred_supplier_id, replenishment_lead_time)
            VALUES (gen_random_uuid(), '${orgId}', '${p.code}', '${p.desc}', '${p.uom}', '${p.cat}', ${p.price}, ${p.rop}, '${p.sup}', ${p.lead})
            RETURNING id
        `);
        prdIds[p.code] = res.rows?.[0]?.id;
        console.log(`   ${res.rows?.[0]?.id ? '✅' : '❌'} ${p.code}`);
    }

    // === INVENTORY ===
    console.log("\n📊 Inventory...");
    const inventory = [
        { ent: ent1, prd: prdIds["PPE-GLV-001"], stock: 50, rop1: 100, rop2: 40 },
        { ent: ent1, prd: prdIds["MRO-LUB-001"], stock: 80, rop1: 50, rop2: 20 },
        { ent: ent1, prd: prdIds["CON-CLN-001"], stock: 100, rop1: 200, rop2: 80 },
        { ent: ent2, prd: prdIds["PPE-HLM-001"], stock: 30, rop1: 50, rop2: 20 },
        { ent: ent2, prd: prdIds["MRO-BRG-001"], stock: 150, rop1: 100, rop2: 40 },
        { ent: ent3, prd: prdIds["PPE-GLV-001"], stock: 500, rop1: 200, rop2: 80 },
        { ent: ent3, prd: prdIds["MRO-LUB-001"], stock: 300, rop1: 100, rop2: 40 }
    ];

    for (const inv of inventory) {
        if (!inv.prd) continue;
        await runQuery(`
            INSERT INTO inventory (id, warehouse_id, product_id, current_stock, rop_level_1, rop_level_2)
            VALUES (gen_random_uuid(), '${inv.ent}', '${inv.prd}', ${inv.stock}, ${inv.rop1}, ${inv.rop2})
        `);
        console.log(`   ${inv.stock <= inv.rop1 ? '⚠️' : '✅'} ${inv.stock}/${inv.rop1}`);
    }

    console.log("\n🏁 Done!");
}

seedAll().catch(console.error);

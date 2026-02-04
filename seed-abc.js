const BASE_URL = "https://indsource.aradhya.gs";
const ABC_ORG_ID = "a8ea52c4-e4c4-4955-8574-7372fe7f35ff";

async function runSql(sql) {
    console.log(`Running: ${sql.substring(0, 100)}...`);
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql })
    });
    return await res.json();
}

async function seed() {
    console.log("Seeding ABC Corporation Inventory...");

    // 1. Get all entities for ABC
    const entitiesRes = await runSql(`SELECT id, name FROM entities WHERE org_id = '${ABC_ORG_ID}'`);
    const entities = entitiesRes.rows;
    console.log(`Found ${entities.length} entities.`);

    // 2. Ensure Products exist for ABC
    const supplierRes = await runSql("SELECT id FROM suppliers LIMIT 1");
    const supplierId = supplierRes.rows[0]?.id;

    const products = [
        { code: 'ABC-MAT-001', desc: 'Industrial Coolant - XT', cat: 'MRO', uom: 'Liters', price: 850, rop: 200 },
        { code: 'ABC-MAT-002', desc: 'Nitrile Gloves - Pro', cat: 'PPE', uom: 'Box', price: 120, rop: 500 },
        { code: 'ABC-MAT-003', desc: 'Safety Goggles - Elite', cat: 'PPE', uom: 'Unit', price: 450, rop: 100 },
        { code: 'ABC-MAT-004', desc: 'Microfiber Wipes', cat: 'Consumables', uom: 'Pack', price: 25, rop: 1000 },
        { code: 'ABC-MAT-005', desc: 'HVAC Filter - High Cap', cat: 'Facility', uom: 'Unit', price: 1200, rop: 50 }
    ];

    for (const p of products) {
        const prodRes = await runSql(`
            INSERT INTO products (org_id, material_code, description, category, uom, base_price, reorder_point, preferred_supplier_id)
            VALUES ('${ABC_ORG_ID}', '${p.code}', '${p.desc}', '${p.cat}', '${p.uom}', ${p.price}, ${p.rop}, '${supplierId}')
            ON CONFLICT (material_code) DO UPDATE SET description = EXCLUDED.description, reorder_point = EXCLUDED.reorder_point
            RETURNING id
        `);
        const productId = prodRes.rows[0].id;

        // Seed stock for EVERY entity found to ensure UI visibility regardless of ID selection
        for (const ent of entities) {
            // Random-ish stock levels to look realistic
            const stock = 50 + Math.floor(Math.random() * 50);
            const agg = 400 + Math.floor(Math.random() * 200);
            const transit = 20 + Math.floor(Math.random() * 50);

            await runSql(`
                INSERT INTO inventory (warehouse_id, product_id, current_stock, aggregator_stock, in_transit_stock, rop_level_1, rop_level_2)
                VALUES ('${ent.id}', '${productId}', ${stock}, ${agg}, ${transit}, ${p.rop}, ${Math.floor(p.rop * 0.4)})
                ON CONFLICT (warehouse_id, product_id) DO UPDATE SET 
                    current_stock = ${stock}, 
                    aggregator_stock = ${agg}, 
                    in_transit_stock = ${transit},
                    rop_level_1 = ${p.rop},
                    rop_level_2 = ${Math.floor(p.rop * 0.4)}
            `);
        }
    }

    console.log("ABC Corporation Seeding complete with 5 items across all plants.");
}

seed().catch(console.error);

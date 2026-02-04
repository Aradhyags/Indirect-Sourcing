const BASE_URL = "https://indsource.aradhya.gs";

async function runSql(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql })
    });
    return await res.json();
}

async function main() {
    console.log("Starting ERP Simulation Migration...");

    // 0. Clean up previous test sessions
    await runSql("DELETE FROM purchase_orders WHERE status IN ('PENDING', 'SENT')");

    // 1. Create External ERP Table
    await runSql(`
        CREATE TABLE IF NOT EXISTS external_erp_inventory (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            material_code TEXT NOT NULL,
            site_code TEXT NOT NULL,
            external_stock INTEGER DEFAULT 0,
            aggregator_stock INTEGER DEFAULT 0,
            in_transit_stock INTEGER DEFAULT 0,
            last_updated_in_erp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            UNIQUE(material_code, site_code)
        )
    `);

    // 2. Ensure we have at least one test organization and entity with codes
    const orgRes = await runSql("SELECT id FROM organizations LIMIT 1");
    let orgId;
    if (orgRes.success && orgRes.rows.length > 0) {
        orgId = orgRes.rows[0].id;
    } else {
        const newOrg = await runSql("INSERT INTO organizations (name) VALUES ('Simulated Corp Ltd') RETURNING id");
        orgId = newOrg.rows[0].id;
    }

    // Update entity codes if they are null
    await runSql(`UPDATE entities SET entity_code = 'BLR-01' WHERE name LIKE '%Bangalore%' AND entity_code IS NULL`);
    await runSql(`UPDATE entities SET entity_code = 'PNE-02' WHERE name LIKE '%Pune%' AND entity_code IS NULL`);

    // Check if we have entities now
    const entityRes = await runSql("SELECT entity_code, id FROM entities WHERE entity_code IS NOT NULL LIMIT 2");
    if (entityRes.rows.length === 0) {
        await runSql(`INSERT INTO entities (org_id, name, entity_code, type) VALUES ('${orgId}', 'Bangalore Hub', 'BLR-01', 'PLANT')`);
    }

    // 3. Ensure we have products to test
    const supplierRes = await runSql("SELECT id FROM suppliers LIMIT 1");
    const supplierId = supplierRes.rows[0]?.id;

    const prodRes = await runSql("SELECT material_code FROM products LIMIT 1");
    if (!prodRes.success || prodRes.rows.length === 0) {
        await runSql(`
            INSERT INTO products (org_id, material_code, description, category, uom, base_price, reorder_point, preferred_supplier_id)
            VALUES 
            ('${orgId}', 'MAT-001', 'Heavy Duty Industrial Lubricant', 'MRO', 'Liters', 1200, 100, '${supplierId}'),
            ('${orgId}', 'MAT-002', 'Safety Gloves - Type A', 'PPE', 'Pairs', 450, 500, '${supplierId}')
            ON CONFLICT (material_code) DO NOTHING
        `);
    } else {
        // Ensure supplier is set even if products existed
        await runSql(`UPDATE products SET preferred_supplier_id = '${supplierId}' WHERE material_code IN ('MAT-001', 'MAT-002')`);
    }

    // 4. Seed External ERP Inventory
    console.log("Seeding External ERP Inventory...");
    await runSql(`
        INSERT INTO external_erp_inventory (material_code, site_code, external_stock, aggregator_stock, in_transit_stock)
        VALUES 
        ('MAT-001', 'BLR-01', 500, 1200, 50),
        ('MAT-002', 'BLR-01', 1200, 3500, 0)
        ON CONFLICT (material_code, site_code) DO UPDATE 
        SET 
            external_stock = EXCLUDED.external_stock, 
            aggregator_stock = EXCLUDED.aggregator_stock,
            in_transit_stock = EXCLUDED.in_transit_stock,
            last_updated_in_erp = NOW()
    `);

    console.log("Migration and Seeding complete.");
}

main().catch(console.error);

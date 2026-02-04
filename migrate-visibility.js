const BASE_URL = "https://indsource.aradhya.gs";

async function runSql(sql) {
    console.log(`Running: ${sql.substring(0, 100)}...`);
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql })
    });
    return await res.json();
}

async function main() {
    console.log("Starting Extended Inventory Migration...");

    // 1. Add columns to inventory
    await runSql("ALTER TABLE inventory ADD COLUMN IF NOT EXISTS aggregator_stock INTEGER DEFAULT 0");
    await runSql("ALTER TABLE inventory ADD COLUMN IF NOT EXISTS in_transit_stock INTEGER DEFAULT 0");

    // 2. Add columns to purchase_orders
    await runSql("ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS product_id UUID REFERENCES products(id)");
    await runSql("ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS supplier_id UUID REFERENCES suppliers(id)");
    await runSql("ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS ordered_quantity INTEGER DEFAULT 0");
    await runSql("ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS acknowledged_at TIMESTAMP WITH TIME ZONE");
    await runSql("ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS vendor_status TEXT");

    // 3. Seed some dummy aggregator/transit data for MAT-001 at Bangalore
    // Assuming we can find the IDs
    const res = await runSql(`
        SELECT i.id 
        FROM inventory i 
        JOIN products p ON i.product_id = p.id 
        JOIN entities e ON i.warehouse_id = e.id 
        WHERE p.material_code = 'MAT-001' AND e.entity_code = 'BLR-01'
    `);

    if (res.success && res.rows.length > 0) {
        const id = res.rows[0].id;
        await runSql(`UPDATE inventory SET aggregator_stock = 450, in_transit_stock = 100 WHERE id = '${id}'`);
        console.log("Seeded dummy visibility data for MAT-001.");
    }

    console.log("Migration complete.");
}

main().catch(console.error);

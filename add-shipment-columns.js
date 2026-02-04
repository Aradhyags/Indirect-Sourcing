const BASE_URL = "http://localhost:3000";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function migrate() {
    console.log("Adding shipment columns to purchase_orders...");

    // Check if columns exist
    const checkRes = await runQuery(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'purchase_orders' 
        AND column_name IN ('tracking_number', 'ship_date', 'carrier_name')
    `);

    const existingCols = (checkRes.data || checkRes.rows || []).map(r => r.column_name);
    console.log("Existing columns:", existingCols);

    if (!existingCols.includes("tracking_number")) {
        console.log("Adding tracking_number...");
        await runQuery(`ALTER TABLE purchase_orders ADD COLUMN tracking_number TEXT`);
    }

    if (!existingCols.includes("carrier_name")) {
        console.log("Adding carrier_name...");
        await runQuery(`ALTER TABLE purchase_orders ADD COLUMN carrier_name TEXT`);
    }

    if (!existingCols.includes("ship_date")) {
        console.log("Adding ship_date...");
        await runQuery(`ALTER TABLE purchase_orders ADD COLUMN ship_date DATE`);
    }

    if (!existingCols.includes("expected_arrival")) {
        console.log("Adding expected_arrival...");
        await runQuery(`ALTER TABLE purchase_orders ADD COLUMN expected_arrival DATE`);
    }

    if (!existingCols.includes("vendor_status")) {
        console.log("Adding vendor_status...");
        await runQuery(`ALTER TABLE purchase_orders ADD COLUMN vendor_status TEXT DEFAULT 'PENDING'`);
    }

    console.log("\n✓ Migration complete!");

    // Verify
    const verifyRes = await runQuery(`
        SELECT column_name, data_type
        FROM information_schema.columns 
        WHERE table_name = 'purchase_orders' 
        ORDER BY ordinal_position
    `);
    console.log("\nPurchase Orders columns:");
    (verifyRes.data || verifyRes.rows || []).forEach(c => {
        console.log(`  - ${c.column_name}: ${c.data_type}`);
    });
}

migrate().catch(console.error);

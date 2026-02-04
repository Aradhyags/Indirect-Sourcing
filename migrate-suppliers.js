const BASE_URL = "https://indsource.aradhya.gs";

async function runSql(sql) {
    console.log(`Running: ${sql.substring(0, 100)}...`);
    try {
        const res = await fetch(`${BASE_URL}/api/query`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sql })
        });
        const data = await res.json();
        console.log(`Result: ${data.success ? 'Success' : 'Error - ' + data.error}`);
        return data;
    } catch (e) {
        console.error("Fetch failed:", e);
    }
}

const MIGRATIONS = [
    // Create Suppliers Table
    `CREATE TABLE IF NOT EXISTS suppliers (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        phone TEXT,
        address TEXT,
        rating DECIMAL(3, 2),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )`,
    // Update Purchase Orders
    `ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS supplier_id UUID REFERENCES suppliers(id)`,
    `ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS vendor_status TEXT DEFAULT 'SENT'`,
    `ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS tracking_number TEXT`,
    `ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS ship_date TIMESTAMP WITH TIME ZONE`,
    `ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS acknowledged_at TIMESTAMP WITH TIME ZONE`,
    // Link Products to Suppliers (Master Catalog)
    `ALTER TABLE products ADD COLUMN IF NOT EXISTS preferred_supplier_id UUID REFERENCES suppliers(id)`
];

async function migrate() {
    for (const sql of MIGRATIONS) {
        await runSql(sql);
    }
    console.log("Migration v2 (Suppliers) complete.");
}

migrate();

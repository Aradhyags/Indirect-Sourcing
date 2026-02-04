
const BASE_URL = "https://indsource.aradhya.gs";

async function runSql(sql) {
    console.log(`Running: ${sql}`);
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql })
    });
    const data = await res.json();
    console.log(`Result: ${data.success ? 'Success' : 'Error - ' + data.error}`);
    return data;
}

const MIGRATIONS = [
    // 1. Entities
    "ALTER TABLE entities ADD COLUMN IF NOT EXISTS entity_code TEXT",

    // 2. Products
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS sub_category TEXT",
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'INR'",
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS moq INTEGER DEFAULT 1",
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS aac INTEGER DEFAULT 0",
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS reorder_qty INTEGER DEFAULT 0",
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS reorder_point INTEGER DEFAULT 0",
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS replenishment_lead_time INTEGER DEFAULT 0",
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS manufacturer TEXT",
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS remarks TEXT",
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS is_site_specific BOOLEAN DEFAULT FALSE",
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS site_id UUID REFERENCES entities(id)"
];

async function migrate() {
    for (const sql of MIGRATIONS) {
        await runSql(sql);
    }
    console.log("Migration complete.");
}

migrate();

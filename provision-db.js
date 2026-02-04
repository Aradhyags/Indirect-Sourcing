// Use global fetch (available in Node.js 18+)

const BASE_URL = "https://indsource.aradhya.gs";

async function runSql(sql) {
    console.log(`Running: ${sql.substring(0, 50)}...`);
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql })
    });
    const data = await res.json();
    console.log(`Result: ${data.success ? 'Success' : 'Error - ' + data.error}`);
    return data;
}

const SCHEMA = [
    `CREATE TABLE IF NOT EXISTS organizations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL,
        tax_id TEXT, 
        billing_address TEXT,
        currency TEXT DEFAULT 'INR',
        timezone TEXT DEFAULT 'Asia/Kolkata',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS entities (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        org_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        entity_code TEXT,
        type TEXT CHECK (type IN ('PLANT', 'WAREHOUSE', 'OFFICE')),
        is_sourcing_independent BOOLEAN DEFAULT TRUE,
        default_bill_to_id UUID, 
        default_ship_to_id UUID,
        city_region TEXT,
        physical_address TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        org_id UUID REFERENCES organizations(id),
        email TEXT UNIQUE NOT NULL,
        full_name TEXT,
        role TEXT CHECK (role IN ('SUPER_ADMIN', 'ORG_ADMIN', 'PLANT_USER')),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS products (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        org_id UUID REFERENCES organizations(id),
        is_private BOOLEAN DEFAULT FALSE,
        material_code TEXT UNIQUE NOT NULL,
        description TEXT NOT NULL,
        category TEXT,
        sub_category TEXT,
        uom TEXT NOT NULL,
        currency TEXT DEFAULT 'INR',
        base_price DECIMAL(12, 2),
        moq INTEGER DEFAULT 1,
        aac INTEGER DEFAULT 0,
        reorder_qty INTEGER DEFAULT 0,
        reorder_point INTEGER DEFAULT 0,
        replenishment_lead_time INTEGER DEFAULT 0,
        manufacturer TEXT,
        remarks TEXT,
        is_site_specific BOOLEAN DEFAULT FALSE,
        site_id UUID REFERENCES entities(id),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS inventory (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        warehouse_id UUID REFERENCES entities(id) ON DELETE CASCADE,
        product_id UUID REFERENCES products(id) ON DELETE CASCADE,
        current_stock INTEGER DEFAULT 0,
        rop_level_1 INTEGER NOT NULL,
        rop_level_2 INTEGER NOT NULL,
        last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS purchase_orders (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        org_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        requesting_entity_id UUID REFERENCES entities(id),
        billing_entity_id UUID REFERENCES entities(id),
        shipping_entity_id UUID REFERENCES entities(id),
        status TEXT,
        total_value DECIMAL(15, 2),
        is_emergency BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS user_site_access (
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        entity_id UUID REFERENCES entities(id) ON DELETE CASCADE,
        PRIMARY KEY (user_id, entity_id)
    )`
];

async function provision() {
    for (const sql of SCHEMA) {
        await runSql(sql);
    }
    console.log("Provisioning complete.");
}

provision();

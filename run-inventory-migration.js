const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function runMigration() {
    console.log("🚀 Running inventory_stock migration...\n");

    try {
        // Create inventory_stock table
        const createResult = await runQuery(`
            CREATE TABLE IF NOT EXISTS inventory_stock (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
                current_stock INTEGER NOT NULL DEFAULT 0,
                rop_level1 INTEGER NOT NULL DEFAULT 10,
                rop_level2 INTEGER NOT NULL DEFAULT 5,
                created_at TIMESTAMPTZ DEFAULT NOW(),
                updated_at TIMESTAMPTZ DEFAULT NOW(),
                UNIQUE(product_id)
            )
        `);
        console.log("✅ Created inventory_stock table:", createResult.success ? "Success" : createResult.error);

        // Create index
        const indexResult = await runQuery(`
            CREATE INDEX IF NOT EXISTS idx_inventory_stock_product ON inventory_stock(product_id)
        `);
        console.log("✅ Created index on product_id:", indexResult.success ? "Success" : indexResult.error);

        // Check if table was created
        const schemaResult = await runQuery(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'inventory_stock' 
            ORDER BY ordinal_position
        `);

        if (schemaResult.success && schemaResult.data) {
            console.log("\n📋 Table schema:");
            schemaResult.data.forEach(col => console.log(`   - ${col.column_name}: ${col.data_type}`));
        }

        // Count existing rows
        const countResult = await runQuery(`SELECT COUNT(*) as cnt FROM inventory_stock`);
        if (countResult.success && countResult.data) {
            console.log(`\n📦 Current inventory records: ${countResult.data[0].cnt}`);
        }

        console.log("\n✅ Migration complete!");
    } catch (err) {
        console.error("❌ Migration error:", err.message);
    }
}

runMigration();

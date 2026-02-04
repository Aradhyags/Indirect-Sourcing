import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';

dotenv.config();

const sql = neon(process.env.DATABASE_URL);

async function runMigration() {
    console.log("🚀 Running inventory_stock migration...\n");

    try {
        // Create inventory_stock table
        await sql`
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
        `;
        console.log("✅ Created inventory_stock table");

        // Create index
        await sql`CREATE INDEX IF NOT EXISTS idx_inventory_stock_product ON inventory_stock(product_id)`;
        console.log("✅ Created index on product_id");

        // Check if table was created
        const result = await sql`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'inventory_stock' 
            ORDER BY ordinal_position
        `;
        console.log("\n📋 Table schema:");
        result.forEach(col => console.log(`   - ${col.column_name}: ${col.data_type}`));

        // Count existing rows
        const count = await sql`SELECT COUNT(*) as cnt FROM inventory_stock`;
        console.log(`\n📦 Current inventory records: ${count[0].cnt}`);

        console.log("\n✅ Migration complete!");
    } catch (err) {
        console.error("❌ Migration error:", err.message);
    }
}

runMigration();

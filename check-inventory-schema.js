const { neon } = require('@neondatabase/serverless');
require('dotenv').config();

const sql = neon(process.env.DATABASE_URL);

async function main() {
    try {
        // Check if inventory_stock table exists
        const tableCheck = await sql`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'inventory_stock' 
            ORDER BY ordinal_position
        `;

        if (tableCheck.length > 0) {
            console.log("inventory_stock table schema:");
            console.log(tableCheck);
        } else {
            console.log("inventory_stock table does NOT exist");

            // Check related tables
            const tables = await sql`
                SELECT table_name FROM information_schema.tables 
                WHERE table_schema = 'public' 
                AND (table_name LIKE '%invent%' OR table_name LIKE '%stock%')
            `;
            console.log("Related tables:", tables);
        }

        // Check for entity that would be the aggregator warehouse
        const entities = await sql`
            SELECT id, name, entity_type FROM entities WHERE entity_type = 'WAREHOUSE' LIMIT 5
        `;
        console.log("\nWarehouse entities:", entities);

    } catch (err) {
        console.error("Error:", err.message);
    }
}

main();

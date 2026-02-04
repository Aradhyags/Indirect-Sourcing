const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

const DUPLICATES = ['a85e91ed-33f4-4256-b6dd-ab19ca3eb132', 'a1c7abd2-3c85-4079-a590-641c9aef0852'];

async function findReferences() {
    console.log("🔍 Finding all references to duplicate entities...\n");

    // Get all tables
    const tables = await runQuery(`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`);
    console.log(`Tables: ${tables.rows?.map(t => t.tablename).join(', ')}`);

    for (const dupId of DUPLICATES) {
        console.log(`\n=== References for ${dupId} ===`);

        // Check each table for this ID
        for (const t of (tables.rows || [])) {
            const tableName = t.tablename;
            // Get columns
            const cols = await runQuery(`SELECT column_name FROM information_schema.columns WHERE table_name = '${tableName}'`);
            const idCols = cols.rows?.filter(c => c.column_name.includes('id') || c.column_name.includes('entity') || c.column_name.includes('warehouse'));

            for (const col of (idCols || [])) {
                const check = await runQuery(`SELECT COUNT(*) as count FROM ${tableName} WHERE "${col.column_name}" = '${dupId}'`);
                if (check.rows?.[0]?.count > 0) {
                    console.log(`Found in ${tableName}.${col.column_name}: ${check.rows[0].count} records`);
                }
            }
        }
    }
}

findReferences().catch(console.error);

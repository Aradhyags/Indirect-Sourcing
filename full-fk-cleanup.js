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
const MASTER_ID = '167df7a8-b8fc-4482-9f8f-33f2618d9e1b';

async function investigate() {
    console.log("🔍 Full FK Investigation\n");

    // Get ALL foreign key constraints referencing entities
    const fks = await runQuery(`
        SELECT
            tc.table_name,
            kcu.column_name,
            tc.constraint_name
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name
        JOIN information_schema.constraint_column_usage ccu ON tc.constraint_name = ccu.constraint_name
        WHERE tc.constraint_type = 'FOREIGN KEY'
          AND ccu.table_name = 'entities'
    `);
    console.log("Foreign keys referencing entities:");
    console.log(JSON.stringify(fks.rows, null, 2));

    // For each duplicate, check each FK table
    for (const dupId of DUPLICATES) {
        console.log(`\n\n=== Checking ${dupId} ===`);
        for (const fk of (fks.rows || [])) {
            const check = await runQuery(`SELECT COUNT(*) as count FROM ${fk.table_name} WHERE "${fk.column_name}" = '${dupId}'`);
            if (check.rows?.[0]?.count > 0) {
                console.log(`Found ${check.rows[0].count} in ${fk.table_name}.${fk.column_name}`);

                // Try to clean it
                console.log(`  -> Updating to MASTER...`);
                const upd = await runQuery(`UPDATE ${fk.table_name} SET "${fk.column_name}" = '${MASTER_ID}' WHERE "${fk.column_name}" = '${dupId}'`);
                console.log(`  -> Result: ${JSON.stringify(upd)}`);
            }
        }
    }

    // Now try to delete
    console.log("\n\n--- Attempting Delete ---");
    for (const dupId of DUPLICATES) {
        console.log(`Deleting ${dupId}...`);
        const del = await runQuery(`DELETE FROM entities WHERE id = '${dupId}'`);
        console.log(`Result: ${JSON.stringify(del)}`);
    }

    // Verify
    console.log("\n--- Verification ---");
    const final = await runQuery(`SELECT id, name FROM entities WHERE name LIKE '%Bangalore%'`);
    console.log(`Remaining: ${final.rows?.length}`);
    final.rows?.forEach(e => console.log(`  ${e.id}: ${e.name}`));
}

investigate().catch(console.error);

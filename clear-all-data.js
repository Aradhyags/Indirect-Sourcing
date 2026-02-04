const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function clearAllData() {
    console.log("🧹 Clearing ALL Data from Tables...\n");
    console.log("⚠️  This will remove ALL data and start fresh.\n");

    // Order matters due to foreign key constraints
    // Delete child tables first, then parent tables

    const tables = [
        // Level 1: Most dependent (child) tables
        'purchase_orders',
        'inventory',
        'user_site_access',

        // Level 2: Mid-level dependencies
        'products',
        'external_erp_inventory',
        'category_owners',

        // Level 3: Core reference tables  
        'suppliers',
        'entities',
        'users',

        // Level 4: Root tables
        'organizations',
        'catalogs',
        'catalog_items',
    ];

    for (const table of tables) {
        console.log(`Deleting from ${table}...`);
        const res = await runQuery(`DELETE FROM ${table}`);
        if (res.success) {
            console.log(`  ✅ Deleted ${res.rowCount || 0} rows`);
        } else {
            console.log(`  ⚠️  ${res.error || 'Error'}`);
        }
    }

    console.log("\n✅ All data cleared. Database is now empty.");
    console.log("\nTo repopulate, you can run seed scripts or use the Admin Console.");
}

clearAllData().catch(console.error);

const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function reviewUserSchema() {
    console.log("=== USERS TABLE ===");
    const users = await runQuery("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'users' ORDER BY ordinal_position");
    users.rows.forEach(r => console.log(`  ${r.column_name}: ${r.data_type}`));

    console.log("\n=== USER_SITE_ACCESS TABLE ===");
    const usa = await runQuery("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'user_site_access' ORDER BY ordinal_position");
    usa.rows.forEach(r => console.log(`  ${r.column_name}: ${r.data_type}`));

    console.log("\n=== CATEGORY_OWNERS TABLE ===");
    const co = await runQuery("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'category_owners' ORDER BY ordinal_position");
    co.rows.forEach(r => console.log(`  ${r.column_name}: ${r.data_type}`));
}

reviewUserSchema().catch(console.error);

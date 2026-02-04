const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function checkSchema() {
    console.log("=== ENTITIES TABLE ===");
    const ent = await runQuery("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'entities' ORDER BY ordinal_position");
    console.log(ent.rows);

    console.log("\n=== ORGANIZATIONS TABLE ===");
    const org = await runQuery("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'organizations' ORDER BY ordinal_position");
    console.log(org.rows);

    console.log("\n=== USERS TABLE ===");
    const usr = await runQuery("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'users' ORDER BY ordinal_position");
    console.log(usr.rows);

    console.log("\n=== USER_SITE_ACCESS TABLE ===");
    const usa = await runQuery("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'user_site_access' ORDER BY ordinal_position");
    console.log(usa.rows);
}

checkSchema().catch(console.error);

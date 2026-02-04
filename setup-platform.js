const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function setupPlatform() {
    console.log("🚀 Setting up Platform with Aggregator Model...\n");

    // 1. Create Super Admin (Platform Admin - no org_id)
    console.log("1. Creating Platform Super Admin...");
    const userRes = await runQuery(`
        INSERT INTO users (id, email, full_name, role, phone, password_hash)
        VALUES (
            gen_random_uuid(),
            'sakthi@aradhyags.com',
            'Sakthi Aradhya',
            'SUPER_ADMIN',
            '+91-9876543210',
            'password'
        )
        RETURNING id
    `);
    console.log("   ✅ Super Admin: sakthi@aradhyags.com / password");
    console.log("   ID:", userRes.rows?.[0]?.id);

    console.log("\n📋 Platform Ready!");
    console.log("\n🏢 Structure:");
    console.log("   Aradhya Global Services = AGGREGATOR (Platform Owner)");
    console.log("   Organizations = Client Enterprises (Tata, L&T, etc.)");
    console.log("   Entities = Plants/Warehouses under each Organization");
    console.log("\n💡 Next: Create Organizations (your clients) via Admin Console");
}

setupPlatform().catch(console.error);

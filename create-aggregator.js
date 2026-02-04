const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function createAggregator() {
    console.log("🏢 Creating Aradhya Global Services (Aggregator)...\n");

    // 1. Create Organization
    const orgRes = await runQuery(`
        INSERT INTO organizations (id, name, street, area, city, state, pin, country, phone, email, gst_number)
        VALUES (
            gen_random_uuid(),
            'Aradhya Global Services',
            'No. 123, Industrial Park Road',
            'Electronic City Phase 2',
            'Bangalore',
            'Karnataka',
            '560100',
            'India',
            '+91-80-12345678',
            'info@aradhyags.com',
            '29AAAAA0000A1Z5'
        )
        RETURNING id
    `);

    const orgId = orgRes.rows?.[0]?.id;
    console.log("✅ Organization created:", orgId);

    // 2. Create Super Admin User
    const userRes = await runQuery(`
        INSERT INTO users (id, org_id, email, full_name, role, phone, password_hash)
        VALUES (
            gen_random_uuid(),
            NULL,
            'sakthi@aradhyags.com',
            'Sakthi Aradhya',
            'SUPER_ADMIN',
            '+91-9876543210',
            'password'
        )
        RETURNING id
    `);
    console.log("✅ Super Admin created:", userRes.rows?.[0]?.id);

    console.log("\n📋 Summary:");
    console.log("   Organization: Aradhya Global Services");
    console.log("   Org ID:", orgId);
    console.log("   Super Admin: sakthi@aradhyags.com / password");
    console.log("\n💡 You can now create entities under this organization!");

    return orgId;
}

createAggregator().catch(console.error);

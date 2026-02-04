const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function addPhoneField() {
    console.log("📱 Adding phone field to users table...\n");

    const result = await runQuery(`
        ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT
    `);

    if (result.success) {
        console.log("✅ Phone column added to users table");
    } else {
        console.log("Result:", result);
    }

    // Verify
    const verify = await runQuery("SELECT column_name FROM information_schema.columns WHERE table_name = 'users'");
    console.log("\nUsers table columns:", verify.rows.map(r => r.column_name));
}

addPhoneField().catch(console.error);

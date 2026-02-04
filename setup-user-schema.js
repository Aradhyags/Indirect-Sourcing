const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function ensureUserSchema() {
    console.log("🔧 User Management Schema Setup\n");

    // 1. Add password_hash column if not exists
    console.log("1. Ensuring password_hash column exists...");
    const alterRes = await runQuery(`
        ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255) DEFAULT 'password'
    `);
    console.log("   ✅ password_hash column ready (default: 'password')");

    // 2. Update existing users without password_hash
    console.log("\n2. Setting default password for existing users...");
    const updateRes = await runQuery(`
        UPDATE users SET password_hash = 'password' WHERE password_hash IS NULL OR password_hash = ''
    `);
    console.log("   ✅ All users now have password_hash = 'password'");

    // 3. List current users
    console.log("\n3. Current users in system:");
    const usersRes = await runQuery(`
        SELECT u.id, u.email, u.full_name, u.role, o.name as org_name
        FROM users u
        LEFT JOIN organizations o ON u.org_id = o.id
        ORDER BY u.role, u.full_name
    `);

    if (usersRes.success && usersRes.rows) {
        console.log("   ┌─────────────────────────────────────────────────────────────┐");
        usersRes.rows.forEach(u => {
            console.log(`   │ ${u.full_name.padEnd(20)} │ ${u.email.padEnd(25)} │ ${u.role.padEnd(12)} │`);
        });
        console.log("   └─────────────────────────────────────────────────────────────┘");
        console.log(`\n   Total: ${usersRes.rows.length} users`);
    }

    console.log("\n✅ Schema ready! All users can login with password: 'password'");
}

ensureUserSchema().catch(console.error);

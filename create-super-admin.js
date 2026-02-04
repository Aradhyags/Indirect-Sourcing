const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function createSuperAdmin() {
    console.log("👤 Creating Super Admin User...\n");

    // 1. Check if password column exists
    const colCheck = await runQuery(`
        SELECT column_name FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'password_hash'
    `);

    if (!colCheck.rows || colCheck.rows.length === 0) {
        console.log("Adding password_hash column...");
        await runQuery("ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT");
    }

    // 2. Create super admin user
    // Note: In production, use proper password hashing (bcrypt)
    const email = "sakthi@aradhyags.com";
    const passwordHash = "password"; // For testing only - should be hashed in production!

    const insertRes = await runQuery(`
        INSERT INTO users (id, email, full_name, role, password_hash, phone)
        VALUES (
            gen_random_uuid(),
            '${email}',
            'Sakthi Aradhya',
            'SUPER_ADMIN',
            '${passwordHash}',
            '+91-9999999999'
        )
        ON CONFLICT (email) DO UPDATE SET role = 'SUPER_ADMIN', password_hash = '${passwordHash}'
    `);

    if (insertRes.success) {
        console.log("✅ Super Admin created successfully!");
        console.log(`   Email: ${email}`);
        console.log(`   Password: password`);
        console.log(`   Role: SUPER_ADMIN`);
    } else {
        // Check if conflict issue - try upsert differently
        console.log("Trying alternative insert...", insertRes.error);

        // Check if user exists
        const existCheck = await runQuery(`SELECT id FROM users WHERE email = '${email}'`);
        if (existCheck.rows && existCheck.rows.length > 0) {
            await runQuery(`UPDATE users SET role = 'SUPER_ADMIN', password_hash = '${passwordHash}' WHERE email = '${email}'`);
            console.log("✅ Existing user updated to Super Admin!");
        } else {
            const simpleInsert = await runQuery(`
                INSERT INTO users (id, email, full_name, role, password_hash)
                VALUES (gen_random_uuid(), '${email}', 'Sakthi Aradhya', 'SUPER_ADMIN', '${passwordHash}')
            `);
            if (simpleInsert.success) {
                console.log("✅ Super Admin created!");
            } else {
                console.log("Error:", simpleInsert.error);
            }
        }
    }

    // Verify
    const verify = await runQuery(`SELECT id, email, role FROM users WHERE email = '${email}'`);
    console.log("\nVerification:", verify.rows);
}

createSuperAdmin().catch(console.error);

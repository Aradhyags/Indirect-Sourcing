const BASE_URL = "https://indsource.aradhya.gs";

async function runSql(sql) {
    console.log(`Running: ${sql.substring(0, 50)}...`);
    try {
        const res = await fetch(`${BASE_URL}/api/query`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sql })
        });
        const data = await res.json();
        console.log(`Result: ${data.success ? 'Success' : 'Error - ' + data.error}`);
        return data;
    } catch (e) {
        console.error("Fetch failed:", e);
    }
}

const MIGRATIONS = [
    // Ensure CASCADE DELETE for users when org is deleted
    `ALTER TABLE users DROP CONSTRAINT IF EXISTS users_org_id_fkey`,
    `ALTER TABLE users ADD CONSTRAINT users_org_id_fkey FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE`
];

async function migrate() {
    for (const sql of MIGRATIONS) {
        await runSql(sql);
    }
    console.log("Migration v3 (Cascade Delete) complete.");
}

migrate();

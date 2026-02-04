const BASE_URL = "http://localhost:3000";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function check() {
    console.log("Checking suppliers schema...");
    const cols = await runQuery("SELECT column_name FROM information_schema.columns WHERE table_name = 'suppliers'");
    console.log("Suppliers columns:", (cols.data || cols.rows || []).map(r => r.column_name));
}

check().catch(console.error);

const BASE_URL = "https://indsource.aradhya.gs";

async function check() {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql: "SELECT column_name FROM information_schema.columns WHERE table_name = 'products'" })
    });
    const data = await res.json();
    console.log(data.rows.map(r => r.column_name));
}

check().catch(console.error);

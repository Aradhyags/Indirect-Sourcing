const BASE_URL = "https://indsource.aradhya.gs";

async function check() {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql: `SELECT id, name FROM organizations` })
    });
    const data = await res.json();
    for (const row of data.rows) {
        console.log(`${row.id} | ${row.name}`);
    }
}

check().catch(console.error);

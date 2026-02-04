const BASE_URL = "https://indsource.aradhya.gs";

async function check() {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql: `SELECT id, name FROM organizations WHERE name LIKE '%ABC%'` })
    });
    const data = await res.json();
    console.log(JSON.stringify(data.rows, null, 2));
}

check().catch(console.error);

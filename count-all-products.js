const BASE_URL = "https://indsource.aradhya.gs";

async function check() {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql: `SELECT COUNT(*) FROM products` })
    });
    const data = await res.json();
    console.log("Total Product Count:", data.rows[0].count);
}

check().catch(console.error);

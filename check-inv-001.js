const BASE_URL = "https://indsource.aradhya.gs";

async function check() {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql: `SELECT warehouse_id, current_stock FROM inventory WHERE product_id = '9e7454cc-be70-4d86-b98d-6590205b29df'` })
    });
    const data = await res.json();
    console.log(JSON.stringify(data.rows, null, 2));
}

check().catch(console.error);

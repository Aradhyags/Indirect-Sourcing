const BASE_URL = "https://indsource.aradhya.gs";
const ABC_ORG_ID = "a8ea52c4-e4c4-4955-8574-7372fe7f35ff";

async function verify() {
    const sql = `SELECT p.id as product_id, p.description as name, p.material_code as code,
                        COALESCE(i.current_stock, 0) as current_stock
                 FROM products p
                 LEFT JOIN inventory i ON p.id = i.product_id
                 WHERE p.org_id = '${ABC_ORG_ID}'`;

    const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql })
    });
    const data = await res.json();
    console.log("Verify Result:", JSON.stringify(data, null, 2));
}

verify().catch(console.error);

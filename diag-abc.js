const BASE_URL = "https://indsource.aradhya.gs";
const ABC_ORG_ID = "a8ea52c4-e4c4-4955-8574-7372fe7f35ff";

async function diag() {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            sql: `SELECT p.id, p.name, p.org_id, i.current_stock, e.name as warehouse, e.id as entity_id
                  FROM products p 
                  LEFT JOIN inventory i ON p.id = i.product_id 
                  LEFT JOIN entities e ON i.warehouse_id = e.id 
                  WHERE p.org_id = '${ABC_ORG_ID}'`
        })
    });
    const data = await res.json();
    console.log("=== ABC Corp Diagnostic ===");
    console.log(JSON.stringify(data, null, 2));

    const checkOrg = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql: `SELECT * FROM organizations WHERE id = '${ABC_ORG_ID}'` })
    });
    console.log("=== Org Check ===");
    console.log(JSON.stringify(await checkOrg.json(), null, 2));
}

diag().catch(console.error);

const BASE_URL = "https://indsource.aradhya.gs";

async function runSql(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql })
    });
    return await res.json();
}

async function main() {
    console.log("Adding unique constraint to inventory...");
    const res = await runSql("ALTER TABLE inventory ADD CONSTRAINT unique_warehouse_product UNIQUE (warehouse_id, product_id)");
    console.log(JSON.stringify(res));
}

main();

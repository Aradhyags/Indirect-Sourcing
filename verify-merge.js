const BASE_URL = "https://indsource.aradhya.gs";
const MASTER_ID = '167df7a8-b8fc-4482-9f8f-33f2618d9e1b';

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function verify() {
    console.log("Verifying Merge...");

    // 1. Check Entities
    const ent = await runQuery(`SELECT id, name, org_id FROM entities WHERE name LIKE '%Bangalore%'`);
    console.log(`Bangalore Entities Found: ${ent.rows.length}`);
    ent.rows.forEach(e => console.log(`- ${e.id}: ${e.name} (Org: ${e.org_id})`));

    const targetEnts = ent.rows.filter(e => e.id === MASTER_ID);
    const otherEnts = ent.rows.filter(e => e.id !== MASTER_ID && e.org_id === 'a8ea52c4-e4c4-4955-8574-7372fe7f35ff');

    if (targetEnts.length === 1 && otherEnts.length === 0) {
        console.log("✅ Entity Merge Verified (for Target Org)");
    } else {
        console.error("❌ Entity Merge Failed. Duplicates still exist in Target Org.");
    }

    // 2. Check Inventory
    const inv = await runQuery(`SELECT product_id, current_stock, rop_level_1, rop_level_2 FROM inventory WHERE warehouse_id = '${MASTER_ID}'`);
    console.log(`Inventory Items in Master: ${inv.rows.length}`);
    inv.rows.forEach(i => console.log(`- Product: ${i.product_id}, Stock: ${i.current_stock}, ROP1: ${i.rop_level_1}, ROP2: ${i.rop_level_2}`));
}

verify();

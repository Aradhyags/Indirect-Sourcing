const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function checkMasterData() {
    console.log("🔍 Checking Master Data...\n");

    // 1. Organizations
    const orgs = await runQuery("SELECT id, name FROM organizations");
    console.log("=== Organizations ===");
    (orgs.rows || []).forEach(o => console.log(`  ${o.name} (${o.id})`));

    // 2. Entities
    const entities = await runQuery("SELECT id, name, entity_code, org_id FROM entities");
    console.log("\n=== Entities ===");
    (entities.rows || []).forEach(e => console.log(`  ${e.name} [${e.entity_code || 'NO_CODE'}] (${e.id})`));

    // 3. Suppliers
    const suppliers = await runQuery("SELECT id, name, email FROM suppliers");
    console.log("\n=== Suppliers ===");
    (suppliers.rows || []).forEach(s => console.log(`  ${s.name} <${s.email}> (${s.id})`));

    // 4. Products with preferred_supplier
    const products = await runQuery(`
        SELECT p.id, p.material_code, p.description, p.base_price, p.reorder_point, p.preferred_supplier_id, s.name as supplier_name
        FROM products p
        LEFT JOIN suppliers s ON p.preferred_supplier_id = s.id
    `);
    console.log("\n=== Products ===");
    (products.rows || []).forEach(p => console.log(`  ${p.material_code}: ${p.description} | Price:₹${p.base_price} ROP:${p.reorder_point} | Supplier: ${p.supplier_name || 'NONE'}`));

    // 5. Inventory
    const inventory = await runQuery(`
        SELECT i.*, p.material_code, e.name as entity_name
        FROM inventory i
        JOIN products p ON i.product_id = p.id
        JOIN entities e ON i.warehouse_id = e.id
    `);
    console.log("\n=== Inventory ===");
    (inventory.rows || []).forEach(inv => console.log(`  ${inv.material_code} @ ${inv.entity_name}: Stock=${inv.current_stock} ROP1=${inv.rop_level_1} ROP2=${inv.rop_level_2}`));

    // 6. Category Owners
    const owners = await runQuery("SELECT * FROM category_owners");
    console.log("\n=== Category Owners ===");
    (owners.rows || []).forEach(o => console.log(`  ${o.category}: ${o.owner_name} <${o.owner_email}>`));

    // 7. Purchase Orders summary
    const pos = await runQuery("SELECT status, COUNT(*) as count FROM purchase_orders GROUP BY status");
    console.log("\n=== Purchase Orders by Status ===");
    (pos.rows || []).forEach(p => console.log(`  ${p.status}: ${p.count}`));
}

checkMasterData().catch(console.error);

const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function verify() {
    console.log("📊 VERIFICATION REPORT\n");

    // 1. Check organizations
    const orgs = await runQuery("SELECT id, name FROM organizations");
    console.log("1. Organizations:", orgs.rows?.length || 0);
    orgs.rows?.forEach(o => console.log(`   - ${o.name}`));

    // 2. Check suppliers
    const sups = await runQuery("SELECT COUNT(*) as count FROM suppliers");
    console.log("\n2. Suppliers:", sups.rows?.[0]?.count);

    // 3. Check entities
    const ents = await runQuery("SELECT name, type FROM entities");
    console.log("\n3. Entities:", ents.rows?.length || 0);
    ents.rows?.forEach(e => console.log(`   - ${e.name} (${e.type})`));

    // 4. Check products
    const prods = await runQuery("SELECT COUNT(*) as count FROM products");
    console.log("\n4. Products:", prods.rows?.[0]?.count);

    // 5. Check inventory below ROP
    const lowStock = await runQuery(`
        SELECT p.material_code, i.current_stock, i.rop_level_1, e.name as entity
        FROM inventory i
        JOIN products p ON i.product_id = p.id
        JOIN entities e ON i.warehouse_id = e.id
        WHERE i.current_stock <= i.rop_level_1
    `);
    console.log("\n5. Low Stock Items:", lowStock.rows?.length || 0);
    lowStock.rows?.forEach(l => console.log(`   ⚠️ ${l.material_code} @ ${l.entity}: ${l.current_stock}/${l.rop_level_1}`));

    // 6. Check PRs
    const prs = await runQuery(`
        SELECT po.id, po.status, po.po_number, p.material_code, s.name as supplier
        FROM purchase_orders po
        JOIN products p ON po.product_id = p.id
        LEFT JOIN suppliers s ON po.supplier_id = s.id
        ORDER BY po.created_at DESC LIMIT 10
    `);
    console.log("\n6. Purchase Orders:", prs.rows?.length || 0);
    prs.rows?.forEach(pr => console.log(`   📝 ${pr.po_number || 'No PO#'} | ${pr.material_code} | ${pr.status} | ${pr.supplier}`));

    // 7. Check users
    const users = await runQuery("SELECT email, role FROM users");
    console.log("\n7. Users:", users.rows?.length || 0);
    users.rows?.forEach(u => console.log(`   👤 ${u.email} (${u.role})`));
}

verify().catch(console.error);

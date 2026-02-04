const BASE_URL = "http://localhost:3000";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function createTestOrders() {
    // Get a vendor
    const vendorRes = await runQuery("SELECT id, name FROM suppliers LIMIT 1");
    const vendor = vendorRes.rows?.[0];
    console.log("Using vendor:", vendor);

    // Get entity
    const entityRes = await runQuery("SELECT id, name, org_id FROM entities LIMIT 1");
    const entity = entityRes.rows?.[0];
    console.log("Using entity:", entity);

    // Get products
    const productRes = await runQuery("SELECT id, description, material_code FROM products LIMIT 3");
    const products = productRes.rows || [];
    console.log("Found products:", products.length);

    // Create test orders for this vendor
    for (let i = 0; i < 3; i++) {
        const product = products[i % products.length];
        const poNumber = `PO-2026-TEST${String(i + 1).padStart(3, '0')}`;

        const sql = `
            INSERT INTO purchase_orders (
                org_id, requesting_entity_id, supplier_id, product_id, 
                po_number, ordered_quantity, total_value, status, 
                requested_delivery_date
            ) VALUES (
                '${entity.org_id}', '${entity.id}', '${vendor.id}', '${product.id}',
                '${poNumber}', ${(i + 1) * 100}, ${(i + 1) * 5000}, 'SENT',
                NOW() + INTERVAL '${7 + i} days'
            )
            RETURNING id, po_number
        `;

        const result = await runQuery(sql);
        console.log(`Created order ${i + 1}:`, result.rows?.[0] || result.error);
    }

    console.log("\n✅ Done! Created 3 test orders for vendor:", vendor.name);
    console.log("View at: http://localhost:3000/vendor/orders?vendorId=" + vendor.id);
}

createTestOrders().catch(console.error);

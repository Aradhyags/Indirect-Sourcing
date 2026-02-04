const BASE_URL = "http://localhost:3000";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function createWarehouseTables() {
    console.log("Creating Warehouse Management tables...\n");

    // 1. Create goods_receipts table
    console.log("1. Creating goods_receipts table...");
    const grnResult = await runQuery(`
        CREATE TABLE IF NOT EXISTS goods_receipts (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            grn_number TEXT NOT NULL UNIQUE,
            purchase_order_id UUID REFERENCES purchase_orders(id),
            supplier_id UUID REFERENCES suppliers(id),
            product_id UUID REFERENCES products(id),
            received_quantity INTEGER NOT NULL,
            received_by TEXT,
            received_at TIMESTAMP DEFAULT NOW(),
            notes TEXT,
            status TEXT DEFAULT 'COMPLETED',
            created_at TIMESTAMP DEFAULT NOW()
        )
    `);
    console.log("   Result:", grnResult.success ? "✓ Created" : grnResult.message || grnResult.error);

    // 2. Create customer_invoices table
    console.log("\n2. Creating customer_invoices table...");
    const invoiceResult = await runQuery(`
        CREATE TABLE IF NOT EXISTS customer_invoices (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            invoice_number TEXT NOT NULL UNIQUE,
            customer_org_id UUID REFERENCES organizations(id),
            customer_entity_id UUID REFERENCES entities(id),
            contract_line_item_id UUID,
            product_id UUID REFERENCES products(id),
            quantity INTEGER NOT NULL,
            unit_price DECIMAL(12,2),
            total_amount DECIMAL(12,2),
            source_grn_id UUID REFERENCES goods_receipts(id),
            source_po_id UUID REFERENCES purchase_orders(id),
            status TEXT DEFAULT 'DRAFT',
            tracking_number TEXT,
            carrier_name TEXT,
            shipped_at TIMESTAMP,
            delivered_at TIMESTAMP,
            created_at TIMESTAMP DEFAULT NOW()
        )
    `);
    console.log("   Result:", invoiceResult.success ? "✓ Created" : invoiceResult.message || invoiceResult.error);

    // 3. Create GRN number sequence
    console.log("\n3. Creating GRN sequence...");
    const seqResult = await runQuery(`
        CREATE SEQUENCE IF NOT EXISTS grn_seq START 1
    `);
    console.log("   Result:", seqResult.success ? "✓ Created" : seqResult.message || seqResult.error);

    // 4. Create customer invoice sequence
    console.log("\n4. Creating customer invoice sequence...");
    const invSeqResult = await runQuery(`
        CREATE SEQUENCE IF NOT EXISTS customer_invoice_seq START 1
    `);
    console.log("   Result:", invSeqResult.success ? "✓ Created" : invSeqResult.message || invSeqResult.error);

    // Verify tables
    console.log("\n=== Verification ===");
    const tables = await runQuery(`
        SELECT table_name FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name IN ('goods_receipts', 'customer_invoices')
    `);
    console.log("Tables created:", tables.rows?.map(r => r.table_name).join(", ") || "None");

    console.log("\n✅ Warehouse management schema ready!");
}

createWarehouseTables().catch(console.error);

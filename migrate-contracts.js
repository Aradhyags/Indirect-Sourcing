const BASE_URL = "http://localhost:3000";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function migrate() {
    console.log("=== CREATING VENDOR CONTRACTS SCHEMA ===\n");

    // 1. Create vendor_contracts table
    console.log("1. Creating vendor_contracts table...");
    const contractsTable = await runQuery(`
        CREATE TABLE IF NOT EXISTS vendor_contracts (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            org_id UUID REFERENCES organizations(id),
            vendor_id UUID NOT NULL REFERENCES suppliers(id),
            contract_number VARCHAR(50) UNIQUE NOT NULL,
            contract_type VARCHAR(20) DEFAULT 'OPEN' CHECK (contract_type IN ('OPEN', 'SPOT')),
            status VARCHAR(30) DEFAULT 'DRAFT',
            start_date DATE,
            end_date DATE,
            total_value_cap DECIMAL(15,2) DEFAULT 0,
            utilized_value DECIMAL(15,2) DEFAULT 0,
            payment_terms VARCHAR(30) DEFAULT 'NET30',
            delivery_terms TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        )
    `);
    console.log(contractsTable.success ? "   ✓ vendor_contracts created" : "   ✗ Error: " + contractsTable.message);

    // 2. Create contract_line_items table
    console.log("2. Creating contract_line_items table...");
    const lineItemsTable = await runQuery(`
        CREATE TABLE IF NOT EXISTS contract_line_items (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            contract_id UUID NOT NULL REFERENCES vendor_contracts(id) ON DELETE CASCADE,
            product_id UUID NOT NULL REFERENCES products(id),
            contracted_price DECIMAL(12,2) NOT NULL,
            min_order_qty INTEGER DEFAULT 1,
            max_order_qty INTEGER,
            lead_time_days INTEGER DEFAULT 7,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            UNIQUE(contract_id, product_id)
        )
    `);
    console.log(lineItemsTable.success ? "   ✓ contract_line_items created" : "   ✗ Error: " + lineItemsTable.message);

    // 3. Create indexes for performance
    console.log("3. Creating indexes...");
    await runQuery(`CREATE INDEX IF NOT EXISTS idx_vendor_contracts_vendor ON vendor_contracts(vendor_id)`);
    await runQuery(`CREATE INDEX IF NOT EXISTS idx_vendor_contracts_status ON vendor_contracts(status)`);
    await runQuery(`CREATE INDEX IF NOT EXISTS idx_contract_line_items_contract ON contract_line_items(contract_id)`);
    await runQuery(`CREATE INDEX IF NOT EXISTS idx_contract_line_items_product ON contract_line_items(product_id)`);
    console.log("   ✓ Indexes created");

    // 4. Verify tables exist
    console.log("\n=== VERIFICATION ===");
    const tables = await runQuery(`
        SELECT table_name FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name IN ('vendor_contracts', 'contract_line_items')
    `);
    console.log("Tables created:", tables.data?.map(t => t.table_name).join(', ') || "None");

    console.log("\n✓ Migration complete!");
}

migrate().catch(console.error);

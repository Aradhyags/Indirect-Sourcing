const BASE_URL = "http://localhost:3000";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function debug() {
    console.log("=== CHECKING VENDOR_CONTRACTS TABLE ===");

    // Check if table exists
    const tableCheck = await runQuery(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = 'vendor_contracts'
    `);
    console.log("Columns:", JSON.stringify(tableCheck.data || tableCheck.rows, null, 2));

    // Check suppliers for vendor selection
    console.log("\n=== SUPPLIERS ===");
    const suppliers = await runQuery(`SELECT id, name FROM suppliers LIMIT 5`);
    console.log(JSON.stringify(suppliers.data || suppliers.rows, null, 2));

    // Try a simple insert
    if (suppliers.data?.length > 0 || suppliers.rows?.length > 0) {
        const vendorId = (suppliers.data || suppliers.rows)[0].id;
        console.log("\n=== TRYING TEST INSERT ===");
        const testInsert = await runQuery(`
            INSERT INTO vendor_contracts (
                vendor_id, contract_number, contract_type, status,
                total_value_cap, payment_terms
            ) VALUES (
                '${vendorId}', 'VC-TEST-001', 'OPEN', 'DRAFT',
                100000, 'NET30'
            )
            RETURNING id, contract_number
        `);
        console.log("Insert result:", JSON.stringify(testInsert, null, 2));
    }
}

debug().catch(console.error);

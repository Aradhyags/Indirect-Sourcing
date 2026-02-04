const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function addPOFields() {
    console.log("📝 Adding PO number and PDF path fields...\n");

    // Add PO number field
    const res1 = await runQuery("ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS po_number TEXT");
    console.log("po_number:", res1.success ? "✅ Added" : res1.error);

    // Add PDF path field
    const res2 = await runQuery("ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS po_pdf_path TEXT");
    console.log("po_pdf_path:", res2.success ? "✅ Added" : res2.error);

    // Verify
    const verify = await runQuery("SELECT column_name FROM information_schema.columns WHERE table_name = 'purchase_orders' AND column_name IN ('po_number', 'po_pdf_path')");
    console.log("\nVerification:", verify.rows.map(r => r.column_name));
}

addPOFields().catch(console.error);

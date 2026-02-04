const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function addTaxFields() {
    console.log("📝 Adding tax fields...\n");

    // Organizations
    console.log("1. Adding tax_id to organizations...");
    await runQuery("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS tax_id TEXT");
    console.log("   ✅ Done");

    // Entities
    console.log("2. Adding gst_number to entities...");
    await runQuery("ALTER TABLE entities ADD COLUMN IF NOT EXISTS gst_number TEXT");
    console.log("   ✅ Done");

    console.log("\n🏁 Tax fields added!");
}

addTaxFields().catch(console.error);

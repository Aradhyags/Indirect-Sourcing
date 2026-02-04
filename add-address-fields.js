const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await res.json();
}

async function addAddressFields() {
    console.log("📍 Adding structured address fields...\n");

    // === ORGANIZATIONS ===
    console.log("1. Updating organizations table...");
    await runQuery("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS street TEXT");
    await runQuery("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS area TEXT");
    await runQuery("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS city TEXT");
    await runQuery("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS state TEXT");
    await runQuery("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS pin TEXT");
    await runQuery("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS country TEXT DEFAULT 'India'");
    await runQuery("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS phone TEXT");
    await runQuery("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS email TEXT");
    await runQuery("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS gst_number TEXT");
    console.log("   ✅ Added: street, area, city, state, pin, country, phone, email, gst_number");

    // === ENTITIES ===
    console.log("\n2. Updating entities table...");
    await runQuery("ALTER TABLE entities ADD COLUMN IF NOT EXISTS street TEXT");
    await runQuery("ALTER TABLE entities ADD COLUMN IF NOT EXISTS area TEXT");
    await runQuery("ALTER TABLE entities ADD COLUMN IF NOT EXISTS city TEXT");
    await runQuery("ALTER TABLE entities ADD COLUMN IF NOT EXISTS state TEXT");
    await runQuery("ALTER TABLE entities ADD COLUMN IF NOT EXISTS pin TEXT");
    await runQuery("ALTER TABLE entities ADD COLUMN IF NOT EXISTS phone TEXT");
    await runQuery("ALTER TABLE entities ADD COLUMN IF NOT EXISTS email TEXT");
    console.log("   ✅ Added: street, area, city, state, pin, phone, email");

    // === SUPPLIERS ===
    console.log("\n3. Updating suppliers table...");
    await runQuery("ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS street TEXT");
    await runQuery("ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS area TEXT");
    await runQuery("ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS city TEXT");
    await runQuery("ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS state TEXT");
    await runQuery("ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS pin TEXT");
    await runQuery("ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS phone TEXT");
    await runQuery("ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS gst_number TEXT");
    console.log("   ✅ Added: street, area, city, state, pin, phone, gst_number");

    console.log("\n🏁 Address fields added to all tables!");
    console.log("\n📋 You can now enter master data with full address details.");
}

addAddressFields().catch(console.error);

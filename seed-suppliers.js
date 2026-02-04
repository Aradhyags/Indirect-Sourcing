const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const response = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await response.json();
}

async function seedSupplier() {
    try {
        console.log("Seeding Global Test Supplier...");
        const supplierId = "11111111-1111-1111-1111-111111111111";

        const res = await runQuery(`
            INSERT INTO suppliers (id, name, email)
            VALUES ('${supplierId}', 'Aradhya Global Aggregator', 'procurement@aradhya.gs')
            ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, email = EXCLUDED.email
        `);
        console.log("Result:", JSON.stringify(res, null, 2));
    } catch (error) {
        console.error("Error:", error);
    }
}

seedSupplier();

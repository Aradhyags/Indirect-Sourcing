const BASE_URL = "https://indsource.aradhya.gs";
const ORG_ID = "a8ea52c4-e4c4-4955-8574-7372fe7f35ff"; // ABC Corp

async function runQuery(sql) {
    const response = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await response.json();
}

async function setupTestData() {
    try {
        console.log("Setting up Test Scenario Data...");

        // 1. Get ABC Products
        const prodRes = await runQuery(`SELECT id, material_code FROM products WHERE org_id = '${ORG_ID}' ORDER BY material_code`);
        const products = prodRes.rows;
        const mat001 = products.find(p => p.material_code === 'ABC-MAT-001');
        const mat002 = products.find(p => p.material_code === 'ABC-MAT-002');

        if (!mat001 || !mat002) throw new Error("Could not find test materials");

        // 2. Get Bangalore Entity
        const entRes = await runQuery(`SELECT id FROM entities WHERE org_id = '${ORG_ID}' AND name LIKE '%Bangalore%'`);
        const bangaloreId = entRes.rows[0].id;

        // 3. Clear existing POs for these materials to avoid clutter
        await runQuery(`DELETE FROM purchase_orders WHERE product_id IN ('${mat001.id}', '${mat002.id}')`);

        // 4. Setup Material 1: In Stock at Hub, Triggering ROP1 at Site
        // Site Stock: 80 (ROP1: 100), Hub Stock: 500
        await runQuery(`
            UPDATE inventory 
            SET current_stock = 80, 
                aggregator_stock = 500,
                rop_level_1 = 100,
                rop_level_2 = 50
            WHERE product_id = '${mat001.id}' AND warehouse_id = '${bangaloreId}'
        `);

        // 5. Setup Material 2: Out of Stock at Hub, Triggering ROP2 at Site
        // Site Stock: 40 (ROP2: 50), Hub Stock: 0
        await runQuery(`
            UPDATE inventory 
            SET current_stock = 40, 
                aggregator_stock = 0,
                rop_level_1 = 100,
                rop_level_2 = 50
            WHERE product_id = '${mat002.id}' AND warehouse_id = '${bangaloreId}'
        `);

        console.log("Test Data Initialized Successfully.");
        console.log("MAT-001: 80 stock (ROP1: 100) | Hub: 500");
        console.log("MAT-002: 40 stock (ROP2: 50) | Hub: 0");

    } catch (error) {
        console.error("Setup Failed:", error);
    }
}

setupTestData();

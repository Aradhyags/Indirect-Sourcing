const BASE_URL = "https://indsource.aradhya.gs";

async function query(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql })
    });
    return await res.json();
}

async function simulate() {
    console.log("Starting Consumption Simulation...");

    // 1. Fetch current external inventory
    const externalRes = await query("SELECT * FROM external_erp_inventory");
    if (!externalRes.success) {
        console.error("Failed to fetch external inventory:", externalRes.error);
        return;
    }

    const records = externalRes.rows;

    for (const record of records) {
        const { material_code, site_code, external_stock, id } = record;

        // 2. Calculate random consumption (10-50 units or 5-10%)
        const consumption = Math.floor(Math.random() * 50) + 10;
        const newStock = Math.max(0, external_stock - consumption);

        console.log(`Consuming ${consumption} units of ${material_code} at ${site_code}. New ERP Stock: ${newStock}`);

        // 3. Update external ERP
        await query(`
            UPDATE external_erp_inventory 
            SET external_stock = ${newStock}, last_updated_in_erp = NOW()
            WHERE id = '${id}'
        `);
    }

    console.log("Consumption Simulation complete.");
}

simulate().catch(console.error);

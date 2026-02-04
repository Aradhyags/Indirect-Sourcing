const BASE_URL = "https://indsource.aradhya.gs";

async function checkSchema() {
    try {
        const sql = `
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'purchase_orders'
            ORDER BY ordinal_position;
        `;
        const response = await fetch(`${BASE_URL}/api/query`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sql }),
        });

        const result = await response.json();
        console.log("purchase_orders columns:");
        console.log(JSON.stringify(result.rows, null, 2));
    } catch (error) {
        console.error("Error:", error);
    }
}

checkSchema();

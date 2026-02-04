const BASE_URL = "https://indsource.aradhya.gs";

async function checkSchema(tableName) {
    try {
        const sql = `
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = '${tableName}'
            ORDER BY ordinal_position;
        `;
        const response = await fetch(`${BASE_URL}/api/query`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sql }),
        });

        const result = await response.json();
        console.log(`${tableName} columns:`);
        console.log(JSON.stringify(result.rows, null, 2));
    } catch (error) {
        console.error("Error:", error);
    }
}

async function run() {
    await checkSchema('products');
    await checkSchema('catalog_items');
}

run();

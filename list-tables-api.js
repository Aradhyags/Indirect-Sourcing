const BASE_URL = "https://indsource.aradhya.gs";

async function listTables() {
    try {
        const sql = `
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
            ORDER BY table_name;
        `;
        const response = await fetch(`${BASE_URL}/api/query`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sql }),
        });

        const result = await response.json();
        console.log(JSON.stringify(result.rows, null, 2));
    } catch (error) {
        console.error("Error:", error);
    }
}

listTables();

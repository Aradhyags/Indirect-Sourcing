const fs = require('fs');
const BASE_URL = "https://indsource.aradhya.gs";
const ABC_ORG_ID = "a8ea52c4-e4c4-4955-8574-7372fe7f35ff";

async function exportEntities() {
    try {
        const res = await fetch(`${BASE_URL}/api/query`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sql: `SELECT id, name FROM entities WHERE org_id = '${ABC_ORG_ID}'` })
        });
        const data = await res.json();
        fs.writeFileSync('entities.json', JSON.stringify(data.rows, null, 2));
        console.log('Entities exported to entities.json');
    } catch (e) {
        console.error(e);
    }
}

exportEntities();

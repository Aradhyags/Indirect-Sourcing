const { Client } = require('pg');

async function listTables() {
    const client = new Client({
        connectionString: "postgresql://postgres.eovubzvxemqonizofiwk:Aradhya_AI_Agent_2025@aws-0-us-east-1.pooler.supabase.com:6543/postgres"
    });

    try {
        await client.connect();
        const res = await client.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
            ORDER BY table_name;
        `);
        console.log(JSON.stringify(res.rows, null, 2));
    } catch (err) {
        console.error(err);
    } finally {
        await client.end();
    }
}

listTables();

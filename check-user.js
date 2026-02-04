const { Pool } = require('pg');
require('dotenv').config({ path: '.env.local' });

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function checkUser() {
    try {
        // Check the user
        const result = await pool.query(
            `SELECT id, email, name, entity_type, org_id, password_hash FROM users WHERE email = $1`,
            ['csakthic@gmail.com']
        );

        console.log('User record:');
        console.log(JSON.stringify(result.rows, null, 2));

        if (result.rows.length > 0) {
            const user = result.rows[0];

            // Check org details if org_id exists
            if (user.org_id) {
                const orgResult = await pool.query(
                    `SELECT id, name FROM organizations WHERE id = $1`,
                    [user.org_id]
                );
                console.log('\nOrganization:');
                console.log(JSON.stringify(orgResult.rows, null, 2));
            }

            // Check if password looks like it's hashed or plain text
            console.log('\nPassword hash length:', user.password_hash?.length || 0);
            console.log('Password starts with $2 (bcrypt):', user.password_hash?.startsWith('$2'));
        }
    } catch (err) {
        console.error('Error:', err);
    } finally {
        await pool.end();
    }
}

checkUser();

const BASE_URL = "https://indsource.aradhya.gs";

async function verify() {
    try {
        const sql = `
            SELECT 
                p.material_code, 
                p.category,
                po.status, 
                po.vendor_status, 
                po.requested_delivery_date,
                po.expected_delivery_date,
                po.tracking_number
            FROM purchase_orders po 
            JOIN products p ON po.product_id = p.id 
            WHERE p.org_id = 'a8ea52c4-e4c4-4955-8574-7372fe7f35ff' 
            ORDER BY po.updated_at DESC 
            LIMIT 5
        `;
        const res = await fetch(BASE_URL + '/api/query', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sql })
        });
        const out = await res.json();
        console.log("Fulfillment Verification Results:");
        console.log(JSON.stringify(out.rows, null, 2));
    } catch (e) {
        console.error(e);
    }
}

verify();

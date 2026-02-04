const BASE_URL = "https://indsource.aradhya.gs";
const ABC_ORG_ID = "a8ea52c4-e4c4-4955-8574-7372fe7f35ff";
const ENTITY_ID = "167df7a8-b8fc-4482-9f8f-33f2618d9e1b"; // Bangalore Plant

async function check() {
    const sql = `SELECT p.id as product_id, p.description as name, p.material_code as code, p.uom, p.description,
                          COALESCE(i.current_stock, 0) as current_stock, 
                          COALESCE(i.aggregator_stock, 0) as aggregator_stock, 
                          COALESCE(i.in_transit_stock, 0) as in_transit_stock,
                          COALESCE(i.rop_level_1, p.reorder_point) as rop_level_1, 
                          COALESCE(i.rop_level_2, CAST(p.reorder_point * 0.5 AS INTEGER)) as rop_level_2,
                          COALESCE((SELECT SUM(po.ordered_quantity) FROM purchase_orders po WHERE po.product_id = p.id AND po.requesting_entity_id = '${ENTITY_ID}' AND po.status IN ('PENDING', 'SENT')), 0) as open_po_qty
                   FROM products p
                   LEFT JOIN inventory i ON p.id = i.product_id AND i.warehouse_id = '${ENTITY_ID}'
                   WHERE p.org_id = '${ABC_ORG_ID}'
                   AND (p.is_site_specific = FALSE OR p.site_id = '${ENTITY_ID}')
                   ORDER BY p.description ASC`;

    const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql })
    });
    const data = await res.json();
    console.log("Found rows:", data.rowCount);
    console.log(JSON.stringify(data.rows, null, 2));
}

check().catch(console.error);

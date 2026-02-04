import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
    try {
        const res = await query('SELECT * FROM external_erp_inventory ORDER BY material_code ASC');
        return NextResponse.json(res);
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

export async function POST(req: Request) {
    try {
        const { action, id, amount } = await req.json();

        if (action === 'consume_all') {
            const externalRes = await query('SELECT * FROM external_erp_inventory');
            if (externalRes.success) {
                for (const record of (externalRes.data as any[])) {
                    const consumption = Math.floor(Math.random() * 50) + 10;
                    const newStock = Math.max(0, record.external_stock - consumption);
                    await query(`UPDATE external_erp_inventory SET external_stock = ${newStock}, last_updated_in_erp = NOW() WHERE id = '${record.id}'`);
                }
            }
            return NextResponse.json({ success: true, message: 'Consumption simulated' });
        }

        if (action === 'sync_to_platform') {
            // Re-use logic from sync-erp.js but as an API call
            const externalRes = await query("SELECT * FROM external_erp_inventory");
            if (!externalRes.success) return NextResponse.json({ success: false, error: externalRes.error });

            for (const record of (externalRes.data as any[])) {
                const { material_code, site_code, external_stock, aggregator_stock, in_transit_stock } = record;
                const mappingRes = await query(`
                    SELECT 
                        p.id as product_id, p.description, p.base_price, p.reorder_point,
                        e.id as warehouse_id, e.name as entity_name, p.preferred_supplier_id,
                        s.name as vendor_name, s.email as vendor_email
                    FROM products p
                    CROSS JOIN entities e
                    LEFT JOIN suppliers s ON p.preferred_supplier_id = s.id
                    WHERE p.material_code = '${material_code}' AND e.entity_code = '${site_code}'
                `);

                if (mappingRes.success && mappingRes.data && (mappingRes.data as any[]).length > 0) {
                    const data = (mappingRes.data as any[])[0];
                    const rop2 = Math.round(data.reorder_point * 0.5);

                    await query(`
                        INSERT INTO inventory (warehouse_id, product_id, current_stock, aggregator_stock, in_transit_stock, rop_level_1, rop_level_2, last_sync_at)
                        VALUES ('${data.warehouse_id}', '${data.product_id}', ${external_stock}, ${aggregator_stock || 0}, ${in_transit_stock || 0}, ${Math.round(data.reorder_point * 0.8)}, ${rop2}, NOW())
                        ON CONFLICT (warehouse_id, product_id) DO UPDATE SET 
                            current_stock = EXCLUDED.current_stock, 
                            aggregator_stock = EXCLUDED.aggregator_stock,
                            in_transit_stock = EXCLUDED.in_transit_stock,
                            last_sync_at = NOW()
                    `);

                    // PO Logic (Simplified for Sync API)
                    if (external_stock <= rop2) {
                        const existingPO = await query(`SELECT id FROM purchase_orders WHERE requesting_entity_id = '${data.warehouse_id}' AND product_id = '${data.product_id}' AND status IN ('PENDING', 'SENT') LIMIT 1`);
                        if (!existingPO.data || (existingPO.data as any[]).length === 0) {
                            await query(`
                                INSERT INTO purchase_orders (org_id, requesting_entity_id, supplier_id, product_id, ordered_quantity, status, total_value, created_at)
                                SELECT org_id, '${data.warehouse_id}', '${data.preferred_supplier_id}', '${data.product_id}', 50, 'PENDING', 25000, NOW()
                                FROM entities WHERE id = '${data.warehouse_id}'
                            `);
                        }
                    }
                }
            }
            return NextResponse.json({ success: true });
        }

        if (action === 'update' && id) {
            const { field, amount } = await req.json();
            const fieldName = field === 'aggregator' ? 'aggregator_stock' : field === 'transit' ? 'in_transit_stock' : 'external_stock';
            await query(`UPDATE external_erp_inventory SET ${fieldName} = ${amount}, last_updated_in_erp = NOW() WHERE id = '${id}'`);
            return NextResponse.json({ success: true });
        }

        return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

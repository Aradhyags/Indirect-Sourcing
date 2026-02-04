const BASE_URL = "https://indsource.aradhya.gs";
const MAIL_SERVICE_URL = "https://ddjlemailmcplhffojfe.aradhya.gs";
const AUTO_RELEASE_THRESHOLD = 50000;

async function query(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql })
    });
    return await res.json();
}

async function sendEmail(options) {
    try {
        const response = await fetch(`${MAIL_SERVICE_URL}/send-email`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                ...options,
                text: options.text || options.html.replace(/<[^>]*>?/gm, ''),
            }),
        });
        return await response.json();
    } catch (error) {
        console.error("Mail Dispatch Error:", error);
        return { success: false, error: error.message };
    }
}

function generatePOTemplate(po) {
    const rows = po.items.map(item => `
        <tr>
            <td style="padding: 12px; border-bottom: 1px solid #eee;">${item.name}<br/><small style="color: #666;">${item.sku}</small></td>
            <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center;">${item.qty}</td>
            <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">${item.price}</td>
        </tr>
    `).join('');

    return `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 8px; overflow: hidden;">
        <div style="background: #1a1a1a; color: white; padding: 40px 20px; text-align: center;">
            <h1 style="margin: 0; font-size: 24px; letter-spacing: 2px;">AUTONOMOUS PURCHASE ORDER</h1>
            <p style="margin: 10px 0 0; opacity: 0.6; font-size: 14px;"># ${po.id}</p>
        </div>
        <div style="padding: 30px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 40px;">
                <div>
                    <h3 style="margin: 0 0 5px; color: #999; font-size: 12px; text-transform: uppercase;">Vendor</h3>
                    <p style="margin: 0; font-weight: bold;">${po.vendorName}</p>
                </div>
                <div style="text-align: right;">
                    <h3 style="margin: 0 0 5px; color: #999; font-size: 12px; text-transform: uppercase;">Ship To</h3>
                    <p style="margin: 0; font-weight: bold;">${po.entityName}</p>
                </div>
            </div>
            
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
                <thead>
                    <tr style="background: #f9f9f9;">
                        <th style="padding: 12px; text-align: left; font-size: 12px; text-transform: uppercase;">Item</th>
                        <th style="padding: 12px; text-align: center; font-size: 12px; text-transform: uppercase;">Qty</th>
                        <th style="padding: 12px; text-align: right; font-size: 12px; text-transform: uppercase;">Amount</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
                <tfoot>
                    <tr>
                        <td colspan="2" style="padding: 12px; font-weight: bold; text-align: right;">Total Amount</td>
                        <td style="padding: 12px; font-weight: bold; text-align: right; color: #cc6600;">₹${po.totalValue}</td>
                    </tr>
                </tfoot>
            </table>

            <div style="padding: 20px; background: #f0fdf4; border-radius: 8px; border: 1px solid #dcfce7;">
                <p style="margin: 0; font-size: 13px; color: #166534;">
                    <strong>AI Note:</strong> This order was autonomously released based on pre-approved guidelines.
                </p>
            </div>
        </div>
        <div style="background: #f9f9f9; padding: 20px; text-align: center; font-size: 12px; color: #999;">
            Powered by Aradhya Autonomous Sourcing Engine
        </div>
    </div>`;
}

async function sync() {
    console.log("Starting ERP Synchronization with Auto-Release...");

    const externalRes = await query("SELECT * FROM external_erp_inventory");
    if (!externalRes.success) return;

    for (const record of externalRes.rows) {
        const { material_code, site_code, external_stock } = record;

        const mappingRes = await query(`
            SELECT 
                p.id as product_id, p.description, p.uom, p.base_price,
                e.id as warehouse_id, e.name as entity_name,
                p.reorder_point, p.preferred_supplier_id,
                s.name as vendor_name, s.email as vendor_email
            FROM products p
            CROSS JOIN entities e
            LEFT JOIN suppliers s ON p.preferred_supplier_id = s.id
            WHERE p.material_code = '${material_code}'
            AND e.entity_code = '${site_code}'
        `);

        if (mappingRes.success && mappingRes.rows.length > 0) {
            const data = mappingRes.rows[0];
            const rop2 = Math.round(data.reorder_point * 0.5);

            // 1. Update Inventory with all Visibility Tiers
            await query(`
                INSERT INTO inventory (warehouse_id, product_id, current_stock, aggregator_stock, in_transit_stock, rop_level_1, rop_level_2, last_sync_at)
                VALUES ('${data.warehouse_id}', '${data.product_id}', ${external_stock}, ${record.aggregator_stock || 0}, ${record.in_transit_stock || 0}, ${Math.round(data.reorder_point * 0.8)}, ${rop2}, NOW())
                ON CONFLICT (warehouse_id, product_id) DO UPDATE SET 
                    current_stock = EXCLUDED.current_stock, 
                    aggregator_stock = EXCLUDED.aggregator_stock,
                    in_transit_stock = EXCLUDED.in_transit_stock,
                    last_sync_at = NOW()
            `);

            // 2. Multi-Stage Replenishment
            if (external_stock <= rop2) {
                const poValue = 25000; // Simulated value
                const isAutoRelease = poValue < AUTO_RELEASE_THRESHOLD;

                console.log(`!!! CRITICAL !!! Stock for ${material_code} is ${external_stock} (ROP2: ${rop2})`);

                // Check for existing open POs for THIS product at THIS site
                const existingPO = await query(`SELECT id FROM purchase_orders WHERE requesting_entity_id = '${data.warehouse_id}' AND product_id = '${data.product_id}' AND status IN ('PENDING', 'SENT') LIMIT 1`);
                if (existingPO.rows.length > 0) {
                    console.log(`ℹ️ Info: Open PO already exists for ${material_code} at this site.`);
                    continue;
                }

                const status = isAutoRelease ? 'SENT' : 'PENDING';
                console.log(`Autonomous Action: Generating [${status}] Purchase Order for ${material_code}...`);

                const poRes = await query(`
                    INSERT INTO purchase_orders 
                    (org_id, requesting_entity_id, supplier_id, product_id, ordered_quantity, status, total_value, created_at)
                    SELECT org_id, '${data.warehouse_id}', '${data.preferred_supplier_id}', '${data.product_id}', 50, '${status}', ${poValue}, NOW()
                    FROM entities WHERE id = '${data.warehouse_id}'
                    RETURNING id
                `);

                if (poRes.success && isAutoRelease) {
                    const poId = poRes.rows[0].id;
                    console.log(`🚀 AUTO-RELEASE: Dispatching PO [${poId}] to ${data.vendor_name}...`);

                    const html = generatePOTemplate({
                        id: poId,
                        vendorName: data.vendor_name,
                        entityName: data.entity_name,
                        totalValue: poValue.toLocaleString(),
                        items: [{ name: data.description, sku: material_code, qty: "50", price: `₹${data.base_price}` }]
                    });

                    await sendEmail({
                        to: data.vendor_email,
                        subject: `AUTONOMOUS PO: ${poId} from Aradhya Platform`,
                        html
                    });

                    await query(`UPDATE purchase_orders SET acknowledged_at = NOW() WHERE id = '${poId}'`);
                    console.log(`✅ Success: PO ${poId} auto-released and dispatched.`);
                } else if (poRes.success) {
                    console.log(`✅ Success: PENDING PO ${poRes.rows[0].id} created for manual review.`);
                }
            }
        }
    }
    console.log("Sync & Auto-Release cycle complete.");
}

sync().catch(console.error);

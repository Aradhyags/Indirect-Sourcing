// Seed test vendor data for the Aggregator-Vendor integration
// Run with: node seed-vendors.js

const BASE_URL = 'http://localhost:3000';

async function runQuery(sql) {
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql })
    });
    return res.json();
}

async function seedVendors() {
    console.log('🏭 Seeding Vendor Master Data...\n');

    // 1. Create test suppliers/vendors
    const vendors = [
        {
            name: 'Raj Industrial Supplies',
            email: 'orders@rajindustrial.com',
            phone: '+91 9876543210',
            street: '123, Industrial Estate',
            area: 'Peenya',
            city: 'Bangalore',
            state: 'Karnataka',
            pin: '560058',
            gst_number: '29AABCR1234M1ZP',
            rating: 4.5
        },
        {
            name: 'Chennai Consumables Co',
            email: 'sales@chennaiconsumables.in',
            phone: '+91 9876543211',
            street: '45, SIDCO Industrial Area',
            area: 'Ambattur',
            city: 'Chennai',
            state: 'Tamil Nadu',
            pin: '600098',
            gst_number: '33AABCC5678N1ZQ',
            rating: 4.2
        },
        {
            name: 'Gujarat Materials Hub',
            email: 'procurement@gujmathub.com',
            phone: '+91 9876543212',
            street: '78, GIDC Estate',
            area: 'Vatva',
            city: 'Ahmedabad',
            state: 'Gujarat',
            pin: '382445',
            gst_number: '24AABCG9012P1ZR',
            rating: 4.8
        }
    ];

    const vendorIds = [];

    for (const vendor of vendors) {
        // Check if vendor already exists
        const existing = await runQuery(`SELECT id FROM suppliers WHERE email = '${vendor.email}'`);

        if (existing.rows && existing.rows.length > 0) {
            console.log(`   ⏭️  Vendor "${vendor.name}" already exists`);
            vendorIds.push(existing.rows[0].id);
            continue;
        }

        const result = await runQuery(`
            INSERT INTO suppliers (name, email, phone, street, area, city, state, pin, gst_number, rating)
            VALUES (
                '${vendor.name}',
                '${vendor.email}',
                '${vendor.phone}',
                '${vendor.street}',
                '${vendor.area}',
                '${vendor.city}',
                '${vendor.state}',
                '${vendor.pin}',
                '${vendor.gst_number}',
                ${vendor.rating}
            )
            RETURNING id
        `);

        if (result.success && result.rows && result.rows[0]) {
            vendorIds.push(result.rows[0].id);
            console.log(`   ✅ Created vendor: ${vendor.name}`);
        } else {
            console.log(`   ❌ Failed to create vendor: ${vendor.name}`, result.error);
        }
    }

    console.log('\n📋 Creating Vendor Contracts...\n');

    // 2. Get the organization ID (TTK Industries)
    const orgResult = await runQuery(`SELECT id FROM organizations WHERE name ILIKE '%TTK%' LIMIT 1`);
    const orgId = orgResult.rows?.[0]?.id;

    if (!orgId) {
        console.log('   ⚠️  No organization found. Creating contracts without org_id.');
    }

    // 3. Create vendor contracts for the first vendor (Raj Industrial)
    if (vendorIds[0]) {
        const contractCheck = await runQuery(`
            SELECT id FROM vendor_contracts WHERE vendor_id = '${vendorIds[0]}'
        `);

        if (contractCheck.rows && contractCheck.rows.length > 0) {
            console.log(`   ⏭️  Contract for Raj Industrial already exists`);
        } else {
            const contractResult = await runQuery(`
                INSERT INTO vendor_contracts (
                    org_id, vendor_id, contract_number, contract_type, status,
                    start_date, end_date, total_value_cap, utilized_value,
                    payment_terms, delivery_terms
                ) VALUES (
                    ${orgId ? `'${orgId}'` : 'NULL'},
                    '${vendorIds[0]}',
                    'VC-2026-001',
                    'ANNUAL',
                    'ACTIVE',
                    '2026-01-01',
                    '2026-12-31',
                    500000,
                    0,
                    'Net 30',
                    'FOB Destination'
                )
                RETURNING id
            `);

            if (contractResult.success && contractResult.rows?.[0]) {
                const contractId = contractResult.rows[0].id;
                console.log(`   ✅ Created contract: VC-2026-001`);

                // 4. Get MAT-001 product ID
                const productResult = await runQuery(`SELECT id FROM products WHERE material_code = 'MAT-001'`);
                const productId = productResult.rows?.[0]?.id;

                if (productId) {
                    // Create contract line item for MAT-001
                    await runQuery(`
                        INSERT INTO contract_line_items (contract_id, product_id, contracted_price, min_order_qty, max_order_qty, lead_time_days)
                        VALUES ('${contractId}', '${productId}', 35.00, 10, 1000, 3)
                    `);
                    console.log(`   ✅ Added MAT-001 (Cotton Waste) to contract at ₹35/unit`);

                    // 5. Map the vendor to the product
                    await runQuery(`
                        UPDATE products SET preferred_supplier_id = '${vendorIds[0]}' WHERE id = '${productId}'
                    `);
                    console.log(`   ✅ Mapped MAT-001 to Raj Industrial Supplies`);
                }
            }
        }
    }

    console.log('\n✨ Vendor seeding complete!\n');

    // Summary
    const vendorCount = await runQuery(`SELECT COUNT(*) as count FROM suppliers`);
    const contractCount = await runQuery(`SELECT COUNT(*) as count FROM vendor_contracts WHERE status = 'ACTIVE'`);
    const mappedProducts = await runQuery(`SELECT COUNT(*) as count FROM products WHERE preferred_supplier_id IS NOT NULL`);

    console.log('📊 Summary:');
    console.log(`   • Vendors: ${vendorCount.rows?.[0]?.count || 0}`);
    console.log(`   • Active Contracts: ${contractCount.rows?.[0]?.count || 0}`);
    console.log(`   • Products with Vendor Mapping: ${mappedProducts.rows?.[0]?.count || 0}`);
}

seedVendors().catch(console.error);

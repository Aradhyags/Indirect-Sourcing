const BASE_URL = "https://indsource.aradhya.gs";

async function runQuery(sql) {
    const response = await fetch(`${BASE_URL}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
    });
    return await response.json();
}

async function generatePONumber() {
    const year = new Date().getFullYear();
    const seqRes = await runQuery(`
        SELECT COALESCE(MAX(CAST(SUBSTRING(po_number FROM 9) AS INTEGER)), 0) + 1 as seq 
        FROM purchase_orders 
        WHERE po_number LIKE 'PO-${year}-%'
    `);
    const seq = (seqRes.rows?.[0]?.seq || 1).toString().padStart(5, '0');
    return `PO-${year}-${seq}`;
}

async function approvePRs() {
    console.log("👮 Starting PR Approval Workflow...");

    try {
        // 1. Fetch requisitions awaiting approval
        const prRes = await runQuery(`
            SELECT po.id, p.material_code, co.owner_name, co.owner_email
            FROM purchase_orders po
            JOIN products p ON po.product_id = p.id
            LEFT JOIN category_owners co ON p.category = co.category
            WHERE po.status = 'PR_PENDING_APPROVAL'
        `);

        if (!prRes.success) throw new Error(prRes.error);
        const requisitions = prRes.rows || [];

        if (requisitions.length === 0) {
            console.log("No requisitions awaiting approval.");
            return;
        }

        for (const pr of requisitions) {
            console.log(`\n✅ Approving PR for ${pr.material_code} (Owner: ${pr.owner_name})`);

            // 2. Generate PO Number
            const poNumber = await generatePONumber();
            console.log(`📄 Generated PO Number: ${poNumber}`);

            // 3. Transition status and assign PO number
            const updateRes = await runQuery(`
                UPDATE purchase_orders 
                SET status = 'PENDING', 
                    vendor_status = 'APPROVED_WAITING_RELEASE',
                    po_number = '${poNumber}',
                    acknowledged_at = NOW()
                WHERE id = '${pr.id}'
            `);

            if (updateRes.success) {
                console.log(`👍 Requisition converted to PO: ${poNumber}`);

                // TODO: Generate PDF and store path
                // const pdfPath = await generatePOPdf(pr.id, poNumber);
                // await runQuery(`UPDATE purchase_orders SET po_pdf_path = '${pdfPath}' WHERE id = '${pr.id}'`);
            }
        }

        console.log("\n🏁 Approval Workflow Complete.");

    } catch (error) {
        console.error("Approval Error:", error);
    }
}

approvePRs();

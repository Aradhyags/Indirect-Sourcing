const { execSync } = require('child_process');

function run(script) {
    console.log(`\n--- Running ${script} ---`);
    try {
        const output = execSync(`node ${script}`).toString();
        console.log(output);
    } catch (err) {
        console.error(`Error running ${script}:`, err.message);
    }
}

async function main() {
    console.log("=== STARTING FULL LIFECYCLE DEMONSTRATION ===");

    // 1. Setup Environment
    run('migrate-erp-sim.js');

    // 2. High Consumption Cycle (Forces stock below ROP2)
    console.log("\n### PHASE 1: MATERIAL CONSUMPTION ###");
    console.log("Simulating high usage at Bangalore Plant...");
    // We manually update ERP to force a trigger for the demo
    const BASE_URL = "https://indsource.aradhya.gs";
    await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql: "UPDATE external_erp_inventory SET external_stock = 40 WHERE material_code = 'MAT-001'" })
    });
    console.log("MAT-001 Stock in ERP forced to 40 units (Below Trigger Level of 50).");

    // 3. Synchronization (The AI Scout identifies the need)
    console.log("\n### PHASE 2: AI SYNCHRONIZATION & DECISION ###");
    run('sync-erp.js');

    console.log("\n### PHASE 3: VERIFICATION ###");
    console.log("Checking for autonomous PO Proposal...");
    const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql: "SELECT id, status FROM purchase_orders WHERE status = 'PENDING' ORDER BY created_at DESC LIMIT 1" })
    });
    const data = await res.json();
    if (data.success && data.rows.length > 0) {
        console.log(`✅ LIFECYCLE SUCCESS: Autonomous PO [${data.rows[0].id}] generated with status [${data.rows[0].status}].`);
    } else {
        console.log("❌ REPLENISHMENT FAILED: No proposal generated.");
    }

    console.log("\n=== DEMONSTRATION COMPLETE ===");
    console.log("Refresh your Replenishment Engine UI to see the live proposal.");
}

main().catch(console.error);

const MAIL_SERVICE_URL = "https://ddjlemailmcplhffojfe.aradhya.gs";

interface MailOptions {
    to: string;
    subject: string;
    html: string;
    text?: string;
}

export async function sendEmail(options: MailOptions) {
    try {
        const response = await fetch(`${MAIL_SERVICE_URL}/send-email`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                ...options,
                text: options.text || options.html.replace(/<[^>]*>?/gm, ''),
            }),
        });

        const result = await response.json();
        console.log("Mail Dispatch Status:", result);
        return result;
    } catch (error) {
        console.error("Mail Dispatch Error:", error);
        return { success: false, error: "Network failure during email dispatch" };
    }
}

export function generatePOTemplate(po: {
    id: string;
    vendorName: string;
    items: Array<{ name: string; sku: string; qty: string; price: string }>;
    totalValue: string;
    entityName: string;
    contractNumber?: string | null;
}) {
    const rows = po.items.map(item => `
        <tr>
            <td style="padding: 12px; border-bottom: 1px solid #eee;">${item.name}<br/><small style="color: #666;">${item.sku}</small></td>
            <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center;">${item.qty}</td>
            <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">${item.price}</td>
        </tr>
    `).join('');

    const contractBadge = po.contractNumber ? `
        <div style="display: inline-block; background: #e7f5e7; color: #166534; padding: 4px 10px; border-radius: 20px; font-size: 11px; margin-top: 8px;">
            📋 Contract: ${po.contractNumber}
        </div>
    ` : '';

    return `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 8px; overflow: hidden;">
        <div style="background: #1a1a1a; color: white; padding: 40px 20px; text-align: center;">
            <h1 style="margin: 0; font-size: 24px; letter-spacing: 2px;">PURCHASE ORDER</h1>
            <p style="margin: 10px 0 0; opacity: 0.6; font-size: 14px;"># ${po.id}</p>
            ${contractBadge}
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
                <tbody>
                    ${rows}
                </tbody>
                <tfoot>
                    <tr>
                        <td colspan="2" style="padding: 12px; font-weight: bold; text-align: right;">Total Amount</td>
                        <td style="padding: 12px; font-weight: bold; text-align: right; color: #cc6600;">${po.totalValue}</td>
                    </tr>
                </tfoot>
            </table>

            <div style="padding: 20px; background: #fff8f0; border-radius: 8px; border: 1px solid #ffefe0;">
                <p style="margin: 0; font-size: 13px; color: #854d0e;">
                    <strong>Next Steps:</strong> Please acknowledge this PO by replying to this email or clicking the tracking link in our portal.
                </p>
            </div>
        </div>
        <div style="background: #f9f9f9; padding: 20px; text-align: center; font-size: 12px; color: #999;">
            Powered by Aradhya Autonomous Sourcing Engine
        </div>
    </div>
    `;
}


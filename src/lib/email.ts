import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

interface PRNotificationData {
    toEmail: string;
    categoryOwnerName: string;
    productName: string;
    materialCode: string;
    quantity: number;
    entityName: string;
    currentStock: number;
    ropLevel: number;
}

export async function sendPRNotification(data: PRNotificationData) {
    console.log('=== EMAIL NOTIFICATION ATTEMPT ===');
    console.log('To:', data.toEmail);
    console.log('Product:', data.productName);
    console.log('RESEND_API_KEY present:', !!process.env.RESEND_API_KEY);

    if (!process.env.RESEND_API_KEY) {
        console.log('RESEND_API_KEY not configured, skipping email');
        console.log('Would have sent PR notification to:', data.toEmail);
        return { success: false, error: 'Email not configured' };
    }

    try {
        // Use Resend's test domain for unverified accounts
        // Change to your verified domain once set up in Resend dashboard
        const fromAddress = 'Aradhya Global Services <onboarding@resend.dev>';

        console.log('Sending email from:', fromAddress);

        const { data: result, error } = await resend.emails.send({
            from: fromAddress,
            to: data.toEmail,
            subject: `🔔 Purchase Requisition Requires Approval - ${data.materialCode}`,
            html: `
            <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0a; color: #ffffff; padding: 40px; border-radius: 16px;">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #7c3aed; margin: 0; font-size: 24px;">Purchase Requisition</h1>
                    <p style="color: #888; margin: 8px 0 0 0;">Requires Your Approval</p>
                </div>
                
                <div style="background: #1a1a1a; padding: 24px; border-radius: 12px; margin-bottom: 24px;">
                    <p style="color: #888; font-size: 14px; margin: 0 0 16px 0;">
                        Dear <strong style="color: #fff;">${data.categoryOwnerName}</strong>,
                    </p>
                    <p style="color: #ccc; font-size: 14px; line-height: 1.6; margin: 0;">
                        A new Purchase Requisition has been auto-generated due to low stock levels and requires your approval.
                    </p>
                </div>
                
                <div style="background: #1a1a1a; padding: 24px; border-radius: 12px; margin-bottom: 24px;">
                    <h3 style="color: #7c3aed; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 16px 0;">Material Details</h3>
                    <table style="width: 100%; font-size: 14px; border-collapse: collapse;">
                        <tr>
                            <td style="color: #888; padding: 8px 0; border-bottom: 1px solid #333;">Material</td>
                            <td style="color: #fff; padding: 8px 0; border-bottom: 1px solid #333; text-align: right; font-weight: bold;">${data.productName}</td>
                        </tr>
                        <tr>
                            <td style="color: #888; padding: 8px 0; border-bottom: 1px solid #333;">Material Code</td>
                            <td style="color: #fff; padding: 8px 0; border-bottom: 1px solid #333; text-align: right; font-family: monospace;">${data.materialCode}</td>
                        </tr>
                        <tr>
                            <td style="color: #888; padding: 8px 0; border-bottom: 1px solid #333;">Requesting Entity</td>
                            <td style="color: #fff; padding: 8px 0; border-bottom: 1px solid #333; text-align: right;">${data.entityName}</td>
                        </tr>
                        <tr>
                            <td style="color: #888; padding: 8px 0; border-bottom: 1px solid #333;">Reorder Quantity</td>
                            <td style="color: #22c55e; padding: 8px 0; border-bottom: 1px solid #333; text-align: right; font-weight: bold;">${data.quantity} units</td>
                        </tr>
                        <tr>
                            <td style="color: #888; padding: 8px 0;">Current Stock</td>
                            <td style="color: #ef4444; padding: 8px 0; text-align: right; font-weight: bold;">${data.currentStock} units</td>
                        </tr>
                    </table>
                </div>
                
                <div style="background: linear-gradient(135deg, #7c3aed22, #7c3aed11); border: 1px solid #7c3aed44; padding: 16px; border-radius: 12px; margin-bottom: 24px;">
                    <p style="color: #7c3aed; font-size: 12px; margin: 0; text-transform: uppercase; letter-spacing: 1px;">
                        ⚠️ Stock Level Critical
                    </p>
                    <p style="color: #ccc; font-size: 13px; margin: 8px 0 0 0;">
                        Current stock (${data.currentStock}) is below ROP Level 2 (${data.ropLevel})
                    </p>
                </div>
                
                <div style="text-align: center;">
                    <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/aggregator/replenishment" style="display: inline-block; background: linear-gradient(135deg, #7c3aed, #5b21b6); color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 14px;">
                        Review & Approve
                    </a>
                </div>
                
                <div style="margin-top: 32px; padding-top: 24px; border-top: 1px solid #333; text-align: center;">
                    <p style="color: #666; font-size: 12px; margin: 0;">
                        Aradhya Global Services • Indirect Sourcing Platform
                    </p>
                </div>
            </div>
            `
        });

        if (error) {
            console.error('Email send error:', error);
            return { success: false, error: error.message };
        }

        console.log('PR notification sent to:', data.toEmail, 'Result:', result);
        return { success: true, messageId: result?.id };
    } catch (error: any) {
        console.error('Email error:', error);
        return { success: false, error: error.message };
    }
}

// Auto-Release PO Notification to Vendor
interface AutoReleasePOData {
    toEmail: string;
    vendorName: string;
    poNumber: string;
    productName: string;
    materialCode: string;
    quantity: number;
    unitPrice: number;
    totalValue: number;
    entityName: string;
    contractNumber: string;
    expectedDelivery: number;
}

export async function sendAutoReleasePONotification(data: AutoReleasePOData) {
    console.log('=== AUTO-RELEASE PO EMAIL ===');
    console.log('To Vendor:', data.toEmail);
    console.log('PO:', data.poNumber);

    if (!process.env.RESEND_API_KEY) {
        console.log('RESEND_API_KEY not configured, skipping email');
        return { success: false, error: 'Email not configured' };
    }

    try {
        const fromAddress = 'Aradhya Global Services <onboarding@resend.dev>';

        const { data: result, error } = await resend.emails.send({
            from: fromAddress,
            to: data.toEmail,
            subject: `🛒 Purchase Order ${data.poNumber} - ${data.materialCode}`,
            html: `
            <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #1a1a2e, #16213e); border-radius: 16px; overflow: hidden;">
                <div style="background: linear-gradient(135deg, #00d4aa, #00b894); padding: 32px; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 24px;">Purchase Order</h1>
                    <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0 0; font-size: 28px; font-weight: bold;">${data.poNumber}</p>
                </div>
                
                <div style="padding: 32px; color: white;">
                    <p style="color: #ccc; font-size: 14px; margin: 0 0 24px 0;">
                        Dear ${data.vendorName},<br><br>
                        A purchase order has been automatically released under contract <strong>${data.contractNumber}</strong>. Please acknowledge and process this order.
                    </p>
                    
                    <div style="background: rgba(255,255,255,0.05); border-radius: 12px; padding: 20px; margin-bottom: 24px;">
                        <table style="width: 100%; border-collapse: collapse; color: #ccc; font-size: 13px;">
                            <tr>
                                <td style="padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.1);"><strong>Material</strong></td>
                                <td style="padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.1); text-align: right;">${data.productName}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.1);"><strong>Material Code</strong></td>
                                <td style="padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.1); text-align: right;">${data.materialCode}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.1);"><strong>Quantity</strong></td>
                                <td style="padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.1); text-align: right;">${data.quantity} units</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.1);"><strong>Unit Price</strong></td>
                                <td style="padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.1); text-align: right;">₹${data.unitPrice.toLocaleString()}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.1);"><strong>Total Value</strong></td>
                                <td style="padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.1); text-align: right; color: #00d4aa; font-weight: bold;">₹${data.totalValue.toLocaleString()}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.1);"><strong>Ship To</strong></td>
                                <td style="padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.1); text-align: right;">${data.entityName}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0;"><strong>Expected Delivery</strong></td>
                                <td style="padding: 8px 0; text-align: right;">${data.expectedDelivery} days</td>
                            </tr>
                        </table>
                    </div>
                    
                    <div style="text-align: center;">
                        <a href="https://indsource.aradhya.gs/shop" style="display: inline-block; background: linear-gradient(135deg, #00d4aa, #00b894); color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 14px;">
                            View in Vendor Portal
                        </a>
                    </div>
                    
                    <p style="color: #888; font-size: 12px; margin: 24px 0 0 0; text-align: center;">
                        This order was auto-released under contract ${data.contractNumber}
                    </p>
                </div>
                
                <div style="padding: 24px; border-top: 1px solid rgba(255,255,255,0.1); text-align: center;">
                    <p style="color: #666; font-size: 12px; margin: 0;">
                        Aradhya Global Services • Indirect Sourcing Platform
                    </p>
                </div>
            </div>
            `
        });

        if (error) {
            console.error('Auto-release PO email error:', error);
            return { success: false, error: error.message };
        }

        console.log('Auto-release PO sent to:', data.toEmail, 'Result:', result);
        return { success: true, messageId: result?.id };
    } catch (error: any) {
        console.error('Auto-release PO email error:', error);
        return { success: false, error: error.message };
    }
}

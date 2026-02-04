import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";

export async function GET(req: NextRequest) {
    const headers = [
        "Material Code",
        "Material Description",
        "Category",
        "Sub Category",
        "UOM",
        "Currency",
        "Unit Price",
        "MOQ",
        "AAC (Average Annual Consumption)",
        "Reorder Qty",
        "Reorder Point",
        "Replenishment Lead Time (Days)",
        "Manufacturer",
        "Remarks",
        "Org.specific",
        "Site Code (If NO to Org.specific)"
    ];

    const data = [
        headers,
        [
            "MAT001",
            "Example Material",
            "Hardware",
            "Fasteners",
            "EA",
            "INR",
            "150.00",
            "10",
            "1200",
            "200",
            "100",
            "15",
            "Reliable MFG",
            "Standard stock item",
            "YES",
            ""
        ],
        [
            "MAT002",
            "Site Specific Item",
            "Tools",
            "Cutting",
            "EA",
            "INR",
            "2500.00",
            "1",
            "50",
            "5",
            "2",
            "7",
            "Precision Corp",
            "Only for Plant 1",
            "NO",
            "PLANT_001"
        ]
    ];

    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Catalog Template");

    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    return new NextResponse(buf, {
        status: 200,
        headers: {
            "Content-Disposition": 'attachment; filename="Catalog_Master_Template.xlsx"',
            "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        }
    });
}

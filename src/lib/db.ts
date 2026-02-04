const BASE_URL = ""; // Uses Next.js rewrite proxy for local dev

interface QueryResponse<T> {
    success: boolean;
    data?: T[];
    rows?: T[]; // API actually returns 'rows'
    error?: string;
    command?: string;
    rowCount?: number;
}

export async function query<T>(sql: string): Promise<QueryResponse<T>> {
    try {
        const response = await fetch(`${BASE_URL}/api/query`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ sql }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            return { success: false, error: `HTTP ${response.status}: ${errorText}` };
        }

        const result = await response.json();
        console.log(`DB Query: "${sql.substring(0, 100)}${sql.length > 100 ? '...' : ''}"`, result);

        // Normalize 'rows' to 'data' for easier frontend consumption
        if (result.success && result.rows && !result.data) {
            result.data = result.rows;
        }

        return result;
    } catch (error: any) {
        console.error("DB Query Error:", error);
        return { success: false, error: error.message || "Unknown network error" };
    }
}

// Server-side query function for API routes (calls production directly)
export async function runQuery(sql: string): Promise<QueryResponse<any>> {
    try {
        const response = await fetch("https://indsource.aradhya.gs/api/query", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ sql }),
        });

        const result = await response.json();

        if (result.rows && !result.data) {
            result.data = result.rows;
        }

        return result;
    } catch (error: any) {
        console.error("DB runQuery Error:", error);
        return { success: false, error: error.message || "Unknown network error" };
    }
}

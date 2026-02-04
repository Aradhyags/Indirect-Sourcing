export interface Product {
    id: string;
    code: string;
    name: string;
    category: string;
    uom: string;
    moq: number;
    price: number;
    stock: number;
    image?: string;
    isPrivate?: boolean;
    orgId?: string;
}

// Empty arrays - populate from database or Admin Console
export const CATEGORIES: string[] = ["ALL"];

export const PRODUCTS: Product[] = [];

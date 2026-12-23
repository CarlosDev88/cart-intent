export type CatalogSource = "D1" | "JUMBO";

export type CatalogAttributes = Record<string, string[]>;

export interface CatalogImage {
    url: string;
    alt: string;
}

export interface CatalogSku {
    externalId: string;
    name: string;
    ean: string | null;
    reference: string | null;

    price: number;
    listPrice: number | null;
    stock: number;

    images: CatalogImage[];
    attributes: CatalogAttributes;

    isActive: boolean;
}

export interface CatalogProduct {
    externalId: string;
    source: CatalogSource;

    name: string;
    slug: string;
    description: string | null;
    reference: string | null;

    brand: string | null;
    categoryPath: string[];

    specifications: CatalogAttributes;
    skus: CatalogSku[];

    isActive: boolean;
}

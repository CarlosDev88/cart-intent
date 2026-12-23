import type {
    CatalogAttributes,
    CatalogProduct,
    CatalogSku,
    CatalogSource,
} from "./catalog.types.js";

import type { VtexProduct } from "./schemas/vtex-product.schema.js";
import type { VtexSku } from "./schemas/vtex-sku.schema.js";

function slugify(value: string): string {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

function cleanText(value?: string | null): string | null {
    return value?.trim() || null;
}

function normalizeDescription(value?: string | null): string | null {
    if (!value) return null;

    return cleanText(
        value
            .replace(/<[^>]*>/g, " ")
            .replace(/&nbsp;/gi, " ")
            .replace(/&amp;/gi, "&")
            .replace(/\s+/g, " "),
    );
}

function normalizeAttributes(
    values: Record<string, string | string[] | null | undefined>,
): CatalogAttributes {
    const attributes: CatalogAttributes = {};

    for (const [key, value] of Object.entries(values)) {
        if (!value) continue;

        const normalized = (Array.isArray(value) ? value : [value])
            .map((item) => item.trim())
            .filter(Boolean);

        if (normalized.length > 0) {
            attributes[key] = [...new Set(normalized)];
        }
    }

    return attributes;
}

function isValidImageUrl(value: string): boolean {
    try {
        const url = new URL(value);
        return url.protocol === "https:" || url.protocol === "http:";
    } catch {
        return false;
    }
}

function normalizeSku(sku: VtexSku): CatalogSku | null {
    const offers = sku.sellers.flatMap((seller) =>
        seller.commertialOffer && seller.commertialOffer.Price > 0
            ? [{ seller, offer: seller.commertialOffer }]
            : [],
    );

    const available = offers.filter(
        ({ offer }) => offer.IsAvailable && offer.AvailableQuantity > 0,
    );

    const selected =
        available.find(({ seller }) => seller.sellerDefault) ??
        available[0] ??
        offers.find(({ seller }) => seller.sellerDefault) ??
        offers[0];

    if (!selected) return null;

    const { offer } = selected;

    return {
        externalId: sku.itemId,
        name: sku.name.trim(),
        ean: cleanText(sku.ean),

        reference: cleanText(
            sku.referenceId?.find(
                (reference) => reference.Key.toLowerCase() === "refid",
            )?.Value,
        ),

        price: Math.round(offer.Price),

        listPrice:
            offer.ListPrice != null
                ? Math.round(offer.ListPrice)
                : null,

        stock: offer.IsAvailable ? offer.AvailableQuantity : 0,

        images: sku.images
            .filter((image) => isValidImageUrl(image.imageUrl))
            .map((image) => ({
                url: image.imageUrl,
                alt: image.imageText || image.imageLabel || sku.name,
            })),

        attributes: normalizeAttributes({
            color: sku.Color ?? sku.color,
            size: sku.Talla ?? sku.talla,
        }),

        isActive: true,
    };
}

export function normalizeProduct(
    product: VtexProduct,
    source: CatalogSource,
): CatalogProduct | null {
    const categoryPath = product.categories
        .map((path) =>
            path.split("/").map((name) => name.trim()).filter(Boolean),
        )
        .sort((a, b) => b.length - a.length)[0] ?? [];

    const skus = product.items
        .map(normalizeSku)
        .filter((sku): sku is CatalogSku => sku !== null);

    if (!categoryPath.length || !skus.length) {
        return null;
    }

    return {
        externalId: product.productId,
        source,

        name: product.productName.trim(),

        slug: slugify(
            `${product.productName}-${source}-${product.productId}`,
        ),

        description: normalizeDescription(product.description),
        reference: cleanText(product.productReference),
        brand: cleanText(product.brand),

        categoryPath,

        specifications: normalizeAttributes({
            material: product.Material,
            origin: product.Origen,
            measurementUnit: product["Unidad De Medida"],
            measurementValue: product["Valor de Medida"],
        }),

        skus,
        isActive: true,
    };
}

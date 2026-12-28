import type { ProductDetail, Sku } from "@cart-intent/shared";

export const productId = "11111111-1111-4111-8111-111111111111";
export const otherProductId = "22222222-2222-4222-8222-222222222222";

export function createSku(
    index = 1,
    overrides: Partial<Sku> = {},
): Sku {
    return {
        id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
        name: `Variante ${index}`,
        ean: null,
        reference: `REF-${index}`,
        price: 2100,
        listPrice: null,
        stock: 5,
        images: [
            {
                url: `https://example.test/sku-${index}.jpg`,
                alt: "Producto",
            },
            {
                url: `https://example.test/sku-${index}-2.jpg`,
                alt: "Otra imagen",
            },
        ],
        attributes: {},
        ...overrides,
    };
}

export function createProductDetail(
    overrides: Partial<ProductDetail> = {},
): ProductDetail {
    const skus = overrides.skus ?? [createSku()];

    const preview =
        skus.find((sku) => sku.stock > 0) ?? skus[0];

    return {
        id: productId,
        name: "Arroz de prueba",
        slug: "arroz-de-prueba",
        brand: {
            id: "33333333-3333-4333-8333-333333333333",
            name: "Diana",
            slug: "diana",
        },
        category: {
            id: "44444444-4444-4444-8444-444444444444",
            name: "Despensa",
            slug: "despensa",
            parentId: null,
        },
        thumbnail: preview?.images[0] ?? null,
        price: preview?.price ?? null,
        listPrice: preview?.listPrice ?? null,
        available: skus.some((sku) => sku.stock > 0),
        skuCount: skus.length,
        defaultSkuId:
            skus.length === 1 && skus[0]!.stock > 0
                ? skus[0]!.id
                : null,
        description: "Descripcion de prueba.",
        reference: "REF-PRODUCTO",
        specifications: {
            origin: ["Nacional"],
            material: ["Algodon"],
        },
        skus,
        ...overrides,
    };
}

export function createVariantProduct(): ProductDetail {
    return createProductDetail({
        name: "Camiseta de prueba",
        skus: [
            createSku(1, {
                name: "Azul S",
                price: 3000,
                stock: 2,
                attributes: {
                    color: ["#245395"],
                    size: ["S"],
                },
            }),
            createSku(2, {
                name: "Azul M",
                price: 4000,
                stock: 0,
                attributes: {
                    color: ["#245395"],
                    size: ["M"],
                },
            }),
            createSku(3, {
                name: "Rojo M",
                price: 9000,
                listPrice: 12000,
                stock: 3,
                attributes: {
                    color: ["#FF0000"],
                    size: ["M"],
                },
            }),
            createSku(4, {
                name: "Rojo L",
                price: 10000,
                stock: 1,
                attributes: {
                    color: ["#FF0000"],
                    size: ["L"],
                },
            }),
        ],
    });
}

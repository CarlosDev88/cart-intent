import {
    PRODUCT_PAGE_SIZE,
    type ProductSummary,
    type ProductListResponse,
} from "@cart-intent/shared";

// Datos reutilizables para las pruebas del catálogo.

export function createProduct(
    overrides: Partial<ProductSummary> = {},
): ProductSummary {
    return {
        id: "11111111-1111-4111-8111-111111111111",
        name: "Arroz Diana 500 G",
        slug: "arroz-diana-500-g",
        brand: {
            id: "22222222-2222-4222-8222-222222222222",
            name: "Diana",
            slug: "diana",
        },
        category: {
            id: "33333333-3333-4333-8333-333333333333",
            name: "Despensa",
            slug: "despensa",
            parentId: null,
        },
        thumbnail: null,
        price: 2100,
        listPrice: 2100,
        available: true,
        skuCount: 1,
        defaultSkuId: "44444444-4444-4444-8444-444444444444",
        ...overrides,
    };
}

export function createProductPage(
    page = 1,
    products: ProductSummary[] = [createProduct()],
    total = 500,
): ProductListResponse {
    return {
        products,
        filters: [],
        total,
        page,
        pageSize: PRODUCT_PAGE_SIZE,
        totalPages: Math.ceil(total / PRODUCT_PAGE_SIZE),
    };
}

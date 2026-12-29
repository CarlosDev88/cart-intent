import type {
    RecommendationQuery,
} from "@cart-intent/shared";

// Separamos las recomendaciones de las consultas
// del catálogo y del carrito.
//
// Cada combinación de producto y OrderForm tiene
// su propia entrada independiente en la caché.

export const recommendationKeys = {
    all: ["recommendations"] as const,

    forCart: (orderFormId: string | null) => [
        "recommendations",
        orderFormId,
    ] as const,

    context: ({
        orderFormId,
        productId,
    }: RecommendationQuery) => [
        "recommendations",
        orderFormId ?? null,
        productId ?? null,
    ] as const,
};
import type {
    Recommendation,
    RecommendationResponse,
} from "@cart-intent/shared";

import { createProduct } from "./catalog.fixture";

export const recommendationProductId =
    "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

export const recommendedProductId =
    "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

export const recommendedSkuId =
    "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

export const recommendationCartId =
    "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

export const otherRecommendationCartId =
    "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";

// Complemento comercial válido según los contratos compartidos.
// Permite modificar cualquier propiedad desde cada prueba.

export function createRecommendation(
    overrides: Partial<Recommendation> = {},
): Recommendation {
    return {
        product: createProduct({
            id: recommendedProductId,
            name: "Leche entera 900 ml",
            slug: "leche-entera-900-ml",
            price: 3150,
            listPrice: 3500,
            available: true,
            skuCount: 1,
            defaultSkuId: recommendedSkuId,
        }),

        intentKey: "breakfast",
        intentName: "Desayuno",
        reasonLabel: "Complementa tu desayuno",
        score: 0.85,

        ...overrides,
    };
}

export function createRecommendationResponse(
    overrides: Partial<RecommendationResponse> = {},
): RecommendationResponse {
    return {
        recommendations: [
            createRecommendation(),
        ],

        recommendationMode: "hybrid",

        ...overrides,
    };
}

export function createEmptyRecommendations():
    RecommendationResponse {
    return {
        recommendations: [],
        recommendationMode: "none",
    };
}

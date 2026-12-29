import {
    recommendationQuerySchema,
    recommendationResponseSchema,
    type RecommendationQuery,
    type RecommendationResponse,
} from "@cart-intent/shared";

import { apiClient } from "./api-client";

// Recupera recomendaciones contextuales utilizando
// el producto consultado, el carrito o ambos.
//
// El ranking, la disponibilidad y la complementariedad
// son responsabilidades exclusivas del backend.

export const recommendationService = {
    getRecommendations(
        context: RecommendationQuery,
        signal?: AbortSignal,
    ): Promise<RecommendationResponse> {
        const query = recommendationQuerySchema.parse(
            context,
        );

        const params = new URLSearchParams();

        if (query.productId) {
            params.set("productId", query.productId);
        }

        if (query.orderFormId) {
            params.set("orderFormId", query.orderFormId);
        }

        return apiClient.get(
            `/recommendations?${params.toString()}`,
            recommendationResponseSchema,
            signal,
        );
    },
};
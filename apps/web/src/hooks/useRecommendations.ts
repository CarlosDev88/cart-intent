import { useQuery } from "@tanstack/react-query";

import type {
    RecommendationQuery,
} from "@cart-intent/shared";

import {
    recommendationService,
} from "../services/recommendation.service";

import {
    recommendationKeys,
} from "../queries/recommendation.keys";

import { ApiError } from "../services/api-client";

// Recupera recomendaciones para el contexto comercial.
//
// Las consultas anteriores pueden cancelarse cuando
// cambia el producto o el identificador del carrito.
//
// No reutilizamos resultados de un contexto anterior
// mientras se recuperan nuevas recomendaciones.

export function useRecommendations(
    context: RecommendationQuery,
    enabled = true,
) {
    const hasContext = Boolean(
        context.productId ||
        context.orderFormId,
    );

    return useQuery({
        queryKey: recommendationKeys.context(context),

        queryFn: ({ signal }) =>
            recommendationService.getRecommendations(
                context,
                signal,
            ),

        enabled: enabled && hasContext,

        retry: (failureCount, error) => {
            if (
                error instanceof ApiError &&
                error.status >= 400 &&
                error.status < 500
            ) {
                return false;
            }

            return failureCount < 1;
        },

        staleTime: 0,

        refetchOnWindowFocus: true,

        refetchOnReconnect: true,
    });
}
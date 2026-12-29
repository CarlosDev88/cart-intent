import { useQuery } from "@tanstack/react-query";

import { cartService } from "../services/cart.service";
import { ApiError } from "../services/api-client";
import { cartKeys } from "../queries/cart.keys";

// Recupera el carrito asociado al identificador actual.
//
// Suspendemos las consultas automáticas durante una
// mutación para evitar sobrescribir el estado optimista.

export function useCartQuery(
    orderFormId: string | null,
    isMutating = false,
) {
    return useQuery({
        queryKey: cartKeys.detail(orderFormId),

        queryFn: ({ signal }) => {
            if (!orderFormId) {
                throw new Error(
                    "No existe un identificador de carrito.",
                );
            }

            return cartService.getById(
                orderFormId,
                signal,
            );
        },

        enabled:
            orderFormId !== null &&
            !isMutating,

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

        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
    });
}
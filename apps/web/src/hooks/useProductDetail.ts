import { useQuery } from "@tanstack/react-query";

import {
    productIdParamsSchema,
} from "@cart-intent/shared";

import { catalogService } from "../services/catalog.service";
import { ApiError } from "../services/api-client";
import { catalogKeys } from "../queries/catalog.keys";

// Consulta el detalle únicamente cuando existe un UUID válido.
//
// No conservamos el detalle anterior como placeholder,
// porque podríamos mostrar información de otro producto.
//
// Los errores definitivos de identificación no necesitan
// reintentos automáticos.

export function useProductDetail(productId?: string) {
    const validation = productIdParamsSchema.safeParse({
        id: productId,
    });

    const query = useQuery({
        queryKey: catalogKeys.detail(productId ?? ""),

        enabled: validation.success,

        queryFn: ({ signal }) => {
            if (!validation.success) {
                throw new Error("Invalid product UUID");
            }

            return catalogService.getProductById(
                validation.data.id,
                signal,
            );
        },

        retry: (failureCount, error) => {
            if (
                error instanceof ApiError &&
                (error.status === 400 || error.status === 404)
            ) {
                return false;
            }

            return failureCount < 1;
        },
    });

    return {
        ...query,
        invalidId: !validation.success,
        notFound:
            query.error instanceof ApiError &&
            query.error.status === 404,
    };
}
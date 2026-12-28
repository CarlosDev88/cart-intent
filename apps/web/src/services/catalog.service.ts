import {
    productListResponseSchema,
    type ProductListResponse,
} from "@cart-intent/shared";

import { apiClient } from "./api-client";

// Consulta los productos de la página solicitada.
// Utiliza el esquema compartido para validar la respuesta del backend.
export const catalogService = {
    getProducts(
        page: number,
        signal?: AbortSignal,
    ): Promise<ProductListResponse> {
        const params = new URLSearchParams({
            page: String(page),
        });

        return apiClient.get(
            `/products?${params.toString()}`,
            productListResponseSchema,
            signal,
        );
    },
};
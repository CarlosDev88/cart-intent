import {
    productListResponseSchema,
    type ProductListResponse,
    type FilterQuery,
} from "@cart-intent/shared";

import { apiClient } from "./api-client";
import { writeFilterParams } from "../utils/filterParams";

// Consulta el catálogo utilizando paginación y filtros.
// Valida la respuesta mediante el esquema compartido.

export const catalogService = {
    getProducts(
        page: number,
        signal?: AbortSignal,
        filters: FilterQuery = {},
    ): Promise<ProductListResponse> {
        const params = writeFilterParams(
            filters,
            new URLSearchParams({
                page: String(page),
            }),
        );

        return apiClient.get(
            `/products?${params.toString()}`,
            productListResponseSchema,
            signal,
        );
    },
};
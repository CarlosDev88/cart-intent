import {
    productListResponseSchema,
    type ProductListResponse,
    type FilterQuery,
    type ProductSort,
} from "@cart-intent/shared";

import { apiClient } from "./api-client";
import { writeFilterParams } from "../utils/filterParams";

// Consulta el catálogo utilizando paginación,
// filtros y ordenamiento.
//
// Valida la respuesta mediante el esquema compartido
// y permite cancelar solicitudes que ya no son necesarias.

export const catalogService = {

    getProducts(
        page: number,
        signal?: AbortSignal,
        filters: FilterQuery = {},
        sort: ProductSort = "default",
    ): Promise<ProductListResponse> {
        const params = writeFilterParams(
            filters,
            new URLSearchParams({
                page: String(page),
            }),
        );

        // El backend utiliza el orden predeterminado
        // cuando no se envía este parámetro.

        if (sort !== "default") {
            params.set("sort", sort);
        }

        return apiClient.get(
            `/products?${params.toString()}`,
            productListResponseSchema,
            signal,
        );
    },
};
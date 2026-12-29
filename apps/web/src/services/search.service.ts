import {
    searchResponseSchema,
    type SearchResponse,
    type FilterQuery,
    type ProductSort,
} from "@cart-intent/shared";

import { apiClient } from "./api-client";

import {
    writeFilterParams,
} from "../utils/filterParams";

// Centraliza las consultas al motor de búsqueda.
//
// Reutilizamos los contratos y filtros compartidos.
// El backend administra la relevancia, las facetas,
// el ordenamiento y la paginación.

export const searchService = {

    search(
        query: string,
        page: number,
        signal?: AbortSignal,
        filters: FilterQuery = {},
        sort: ProductSort = "default",
    ): Promise<SearchResponse> {
        const params = writeFilterParams(
            filters,
            new URLSearchParams({
                q: query,
                page: String(page),
            }),
        );

        if (sort !== "default") {
            params.set("sort", sort);
        }

        return apiClient.get(
            `/search?${params.toString()}`,
            searchResponseSchema,
            signal,
        );
    },

};
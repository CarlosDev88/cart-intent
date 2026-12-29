import type {
    FilterQuery,
    ProductSort,
} from "@cart-intent/shared";

import {
    writeFilterParams,
} from "../utils/filterParams";

// Cada combinación de búsqueda, página, filtros
// y ordenamiento tiene una entrada independiente.
//
// La caché de búsqueda no se mezcla con la del
// catálogo general ni con el detalle de productos.

export const searchKeys = {

    all: ["search"] as const,

    list: (
        query: string,
        page: number,
        filters: FilterQuery = {},
        sort: ProductSort = "default",
    ) => [
        "search",
        "products",
        {
            query,
            page,
            filters: writeFilterParams(filters).toString(),
            sort,
        },
    ] as const,

};
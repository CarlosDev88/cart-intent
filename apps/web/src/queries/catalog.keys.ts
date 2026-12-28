import type {
    FilterQuery,
    ProductSort,
} from "@cart-intent/shared";

import { writeFilterParams } from "../utils/filterParams";

// Cada combinación de página, filtros y ordenamiento
// tiene su propia entrada independiente en la caché.
//
// El tipo de vista no forma parte de la clave porque
// únicamente modifica la presentación de los productos.

export const catalogKeys = {
    all: ["catalog"] as const,

    list: (
        page: number,
        filters: FilterQuery = {},
        sort: ProductSort = "default",
    ) => [
        "catalog",
        "products",
        {
            page,
            filters: writeFilterParams(filters).toString(),
            sort,
        },
    ] as const,
};
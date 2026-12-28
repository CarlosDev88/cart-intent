import type {
    FilterQuery,
    ProductSort,
} from "@cart-intent/shared";

import { writeFilterParams } from "../utils/filterParams";

// Separamos la caché de los listados y los detalles.
//
// Cada producto tiene su propia entrada independiente.
// Esto evita reutilizar información de otro producto
// cuando el usuario navega entre distintas PDP.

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

    detail: (id: string) => [
        "catalog",
        "product",
        id,
    ] as const,
};
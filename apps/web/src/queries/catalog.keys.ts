import type { FilterQuery } from "@cart-intent/shared";

import { writeFilterParams } from "../utils/filterParams";

// Cada combinación de filtros y página tiene
// su propia entrada independiente en la caché.

export const catalogKeys = {
    all: ["catalog"] as const,

    list: (
        page: number,
        filters: FilterQuery = {},
    ) => [
        "catalog",
        "products",
        {
            page,
            filters: writeFilterParams(filters).toString(),
        },
    ] as const,
};
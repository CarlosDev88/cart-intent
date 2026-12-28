import { z } from "zod";
import { productListResponseSchema } from "../catalog/product-list.schema.js";

// Reutilizamos la estructura de respuesta del catálogo
// e informamos qué método de búsqueda se utilizó.

export const searchResponseSchema = productListResponseSchema.extend({
    searchMode: z.enum(["hybrid", "lexical"]),
    matchMode: z.enum([
        "strict",
        "relaxed",
        "semantic",
        "none",
    ]),
});

export type SearchResponse = z.infer<typeof searchResponseSchema>;
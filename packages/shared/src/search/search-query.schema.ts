import { z } from "zod";
import { productListQuerySchema } from
    "../catalog/product-list.schema.js";

// Reutilizamos los filtros y la paginación del catálogo,
// agregando el texto ingresado por el usuario.

export const searchQuerySchema =
    productListQuerySchema.safeExtend({
        q: z.string()
            .trim()
            .min(1)
            .max(200)
            .transform(
                (value) => value.replace(/\s+/g, " "),
            ),
    });

export type SearchQuery = z.infer<typeof searchQuerySchema>;
import { z } from "zod";
import { productListQuerySchema } from "../catalog/product-list.schema.js";

// Validamos el texto de búsqueda y reutilizamos
// la configuración de paginación del catálogo.

export const searchQuerySchema = productListQuerySchema.extend({
    q: z.string()
        .trim()
        .min(1)
        .max(200)
        .transform((value) => value.replace(/\s+/g, " ")),
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;
import { z } from "zod";

import {
    productSummarySchema,
} from "../catalog/product.schema.js";

// Reutilizamos el resumen del catálogo para mostrar
// las mismas tarjetas de producto en las recomendaciones.
//
// Incluimos la intención y la explicación que justifican
// por qué el producto fue recomendado.

export const recommendationSchema = z.object({
    product: productSummarySchema,

    intentKey: z.string(),
    intentName: z.string(),

    reasonLabel: z.string(),

    score: z.number().min(0).max(1),
});

// El modo permite identificar si las recomendaciones
// utilizaron embeddings, reglas o no encontraron candidatos.

export const recommendationResponseSchema = z.object({
    recommendations: z.array(recommendationSchema).max(5),

    recommendationMode: z.enum([
        "hybrid",
        "rules",
        "none",
    ]),
});

export type Recommendation = z.infer<
    typeof recommendationSchema
>;

export type RecommendationResponse = z.infer<
    typeof recommendationResponseSchema
>;
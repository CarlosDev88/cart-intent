import { z } from "zod";

// Las recomendaciones pueden generarse desde un carrito,
// desde un producto consultado en la PDP o combinando ambos.

export const recommendationQuerySchema = z.object({
    orderFormId: z.uuid().optional(),
    productId: z.uuid().optional(),
}).refine(
    (value) =>
        value.orderFormId !== undefined ||
        value.productId !== undefined,
    {
        message:
            "Debe proporcionar un carrito o un producto.",
    },
);

export type RecommendationQuery = z.infer<
    typeof recommendationQuerySchema
>;
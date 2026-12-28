import { z } from "zod";

import {
    skuSchema,
    catalogImageSchema,
    catalogAttributesSchema,
} from "./sku.schema.js";

export const productSummarySchema = z.object({
    id: z.uuid(),
    name: z.string(),
    slug: z.string(),

    brand: z.object({
        id: z.uuid(),
        name: z.string(),
        slug: z.string(),
    }).nullable(),

    category: z.object({
        id: z.uuid(),
        name: z.string(),
        slug: z.string(),
        parentId: z.uuid().nullable(),
    }),

    thumbnail: catalogImageSchema.nullable(),

    price: z.number().int().nonnegative().nullable(),
    listPrice: z.number().int().nonnegative().nullable(),

    available: z.boolean(),
    skuCount: z.number().int().nonnegative(),
    defaultSkuId: z.uuid().nullable(),
});

export const productDetailSchema = productSummarySchema.extend({
    description: z.string().nullable(),
    reference: z.string().nullable(),
    specifications: catalogAttributesSchema,
    skus: z.array(skuSchema),
});

export type ProductSummary = z.infer<typeof productSummarySchema>;
export type ProductDetail = z.infer<typeof productDetailSchema>;
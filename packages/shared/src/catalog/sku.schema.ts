import { z } from "zod";

export const catalogImageSchema = z.object({
    url: z.string().url(),
    alt: z.string(),
});

export const catalogAttributesSchema = z.record(
    z.string(),
    z.array(z.string()),
);

export const skuSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    ean: z.string().nullable(),
    reference: z.string().nullable(),
    price: z.number().int().nonnegative(),
    listPrice: z.number().int().nonnegative().nullable(),
    stock: z.number().int().nonnegative(),
    images: z.array(catalogImageSchema),
    attributes: catalogAttributesSchema,
});

export type Sku = z.infer<typeof skuSchema>;
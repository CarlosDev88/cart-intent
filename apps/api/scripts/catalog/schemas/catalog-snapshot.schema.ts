import { z } from "zod";

const attributesSchema = z.record(
    z.string(),
    z.array(z.string()),
);

const imageSchema = z.object({
    url: z.string().url(),
    alt: z.string(),
});

const skuSchema = z.object({
    externalId: z.string().min(1),
    name: z.string().min(1),
    ean: z.string().nullable(),
    reference: z.string().nullable(),

    price: z.number().int().nonnegative(),
    listPrice: z.number().int().nonnegative().nullable(),
    stock: z.number().int().nonnegative(),

    images: z.array(imageSchema),
    attributes: attributesSchema,
    isActive: z.boolean(),
});

export const catalogSnapshotSchema = z.array(
    z.object({
        externalId: z.string().min(1),
        source: z.enum(["D1", "JUMBO"]),

        name: z.string().min(1),
        slug: z.string().min(1),
        description: z.string().nullable(),
        reference: z.string().nullable(),

        brand: z.string().nullable(),
        categoryPath: z.array(z.string().min(1)).min(1),

        specifications: attributesSchema,
        skus: z.array(skuSchema).min(1),

        isActive: z.boolean(),
    }),
).min(1);

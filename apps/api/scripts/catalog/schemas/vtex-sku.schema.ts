import { z } from "zod";
import { vtexImageSchema } from "./vtex-image.schema.js";
import { vtexSellerSchema } from "./vtex-offer.schema.js";

const attributeSchema = z
    .union([z.string(), z.array(z.string())])
    .nullish();

export const vtexSkuSchema = z.object({
    itemId: z.string().min(1),
    name: z.string().min(1),
    nameComplete: z.string().nullish(),
    ean: z.string().nullish(),

    referenceId: z.array(
        z.object({
            Key: z.string(),
            Value: z.string(),
        }),
    ).nullish(),

    measurementUnit: z.string().nullish(),
    unitMultiplier: z.number().positive().nullish(),

    variations: z.array(z.string()).nullish(),

    Color: attributeSchema,
    Talla: attributeSchema,
    color: attributeSchema,
    talla: attributeSchema,

    images: z.array(vtexImageSchema).default([]),
    sellers: z.array(vtexSellerSchema).default([]),
});

export type VtexSku = z.infer<typeof vtexSkuSchema>;

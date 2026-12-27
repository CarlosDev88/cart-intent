import { z } from "zod";
import { vtexSkuSchema } from "./vtex-sku.schema.js";

const specificationSchema = z.array(z.string()).nullish();

export const vtexProductSchema = z.object({
    productId: z.string().min(1),
    productName: z.string().min(1),
    productReference: z.string().nullish(),

    brand: z.string().nullish(),
    linkText: z.string().nullish(),
    description: z.string().nullish(),

    categoryId: z.string().min(1),
    categories: z.array(z.string()).min(1),
    categoriesIds: z.array(z.string()).min(1),

    allSpecifications: z.array(z.string()).nullish(),

    Marca: specificationSchema,
    Material: specificationSchema,
    Origen: specificationSchema,
    Color: specificationSchema,
    Talla: specificationSchema,

    "Unidad De Medida": specificationSchema,
    "Valor de Medida": specificationSchema,

    items: z.array(vtexSkuSchema).min(1),
});

export type VtexProduct = z.infer<typeof vtexProductSchema>;

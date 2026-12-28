import { z } from "zod";

// Definimos los tipos de filtros que el backend devolverá
// al frontend según los productos disponibles.
//
// Cada opción contiene la cantidad de productos únicos
// que corresponden con ese valor.

export const filterOptionSchema = z.object({
    value: z.string(),
    label: z.string(),
    quantity: z.number().int().nonnegative(),
    selected: z.boolean(),
});

export const categoryFilterOptionSchema =
    filterOptionSchema.extend({
        parentValue: z.string().nullable(),
        depth: z.number().int().nonnegative(),
    });

export const checkboxFilterSchema = z.object({
    key: z.enum(["brand", "color", "sizeAttr"]),
    label: z.string(),
    type: z.literal("checkbox"),
    values: z.array(filterOptionSchema),
});

export const categoryFilterSchema = z.object({
    key: z.enum(["dept", "category"]),
    label: z.string(),
    type: z.literal("category"),
    values: z.array(categoryFilterOptionSchema),
});

export const priceRangeSchema = z.object({
    min: z.number().int().nonnegative(),
    max: z.number().int().nonnegative(),
}).refine(
    ({ min, max }) => min <= max,
    {
        message: "Invalid price range",
        path: ["max"],
    },
);

export const priceFilterSchema = z.object({
    key: z.literal("price"),
    label: z.string(),
    type: z.literal("range"),
    range: priceRangeSchema.nullable(),
});

export const filterSchema = z.discriminatedUnion(
    "type",
    [
        checkboxFilterSchema,
        categoryFilterSchema,
        priceFilterSchema,
    ],
);

export const filterResponseSchema = z.array(filterSchema);

export type FilterOption = z.infer<typeof filterOptionSchema>;
export type Filter = z.infer<typeof filterSchema>;
export type FilterResponse = z.infer<typeof filterResponseSchema>;
import { z } from "zod";

// Los filtros deben poder representarse en la URL.
// Permitimos valores individuales o múltiples dentro
// de un mismo filtro, eliminando valores duplicados.

const filterValueSchema = z.string()
    .trim()
    .min(1)
    .max(160);

const multipleFilterValuesSchema = z.union([
    filterValueSchema,
    z.array(filterValueSchema).min(1).max(20),
])
    .transform((value) => {
        const values = Array.isArray(value)
            ? value
            : [value];

        return [...new Set(values)];
    })
    .optional();

const priceSchema = z.string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(
        z.number()
            .int()
            .nonnegative()
            .max(2147483647),
    )
    .optional();

export const filterQueryShape = {
    dept: filterValueSchema.optional(),
    category: multipleFilterValuesSchema,
    brand: multipleFilterValuesSchema,
    color: multipleFilterValuesSchema,
    sizeAttr: multipleFilterValuesSchema,
    min: priceSchema,
    max: priceSchema,
};

export const filterQuerySchema = z.object(filterQueryShape)
    .refine(
        ({ min, max }) =>
            min === undefined ||
            max === undefined ||
            min <= max,
        {
            message: "Minimum price cannot exceed maximum price",
            path: ["max"],
        },
    );

export type FilterQuery = z.infer<typeof filterQuerySchema>;
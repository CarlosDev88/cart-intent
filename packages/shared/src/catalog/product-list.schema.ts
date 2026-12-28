import { z } from "zod";

import { productSummarySchema } from "./product.schema.js";

import { filterQuerySchema } from "../filters/filter-query.schema.js";

import { filterResponseSchema } from "../filters/filter-response.schema.js";

export const PRODUCT_PAGE_SIZE = 20;

// Opciones de ordenamiento compartidas entre cliente y servidor.

export const productSortSchema = z.enum([
    "default",
    "price-asc",
    "price-desc",
    "name-asc",
    "name-desc",
]);

export const productListQuerySchema =
    filterQuerySchema.safeExtend({
        page: z.string()
            .regex(/^[1-9]\d*$/)
            .transform(Number)
            .pipe(
                z.number().int().min(1).max(100000),
            )
            .default(1),

        sort: productSortSchema.optional(),
    });

export const productIdParamsSchema = z.object({
    id: z.uuid(),
});

export const productListResponseSchema = z.object({
    products: z.array(productSummarySchema),
    filters: filterResponseSchema,
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    pageSize: z.literal(PRODUCT_PAGE_SIZE),
    totalPages: z.number().int().nonnegative(),
});

export type ProductSort = z.infer<typeof productSortSchema>;

export type ProductListQuery = z.infer<
    typeof productListQuerySchema
>;

export type ProductListResponse = z.infer<
    typeof productListResponseSchema
>;
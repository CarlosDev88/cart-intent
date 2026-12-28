import { z } from "zod";
import { productSummarySchema } from "./product.schema.js";
import { filterQuerySchema } from "../filters/filter-query.schema.js";

import { filterResponseSchema } from "../filters/filter-response.schema.js";

export const PRODUCT_PAGE_SIZE = 20;

export const productListQuerySchema =
    filterQuerySchema.safeExtend({
        page: z.string()
            .regex(/^[1-9]\d*$/)
            .transform(Number)
            .pipe(
                z.number().int().min(1).max(100000),
            )
            .default(1),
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

export type ProductListQuery = z.infer<typeof productListQuerySchema>;

export type ProductListResponse = z.infer<
    typeof productListResponseSchema
>;
import { z } from "zod";

export const healthSchema = z.object({
    status: z.literal("ok"),
    service: z.string(),
});

export type HealthResponse = z.infer<typeof healthSchema>;

export * from "./catalog/sku.schema.js";
export * from "./catalog/product.schema.js";
export * from "./catalog/product-list.schema.js";
export * from "./search/search-query.schema.js";
export * from "./search/search-response.schema.js";
export * from "./filters/filter-query.schema.js";
export * from "./filters/filter-response.schema.js";
export * from "./cart/order-form.schema.js";
export * from "./recommendations/recommendation-query.schema.js";
export * from "./recommendations/recommendation-response.schema.js";
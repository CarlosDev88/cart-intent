import { z } from "zod";

export const vtexOfferSchema = z.object({
    Price: z.number().nonnegative(),
    ListPrice: z.number().nonnegative().nullish(),
    AvailableQuantity: z.number().int().nonnegative(),
    IsAvailable: z.boolean(),
});

export const vtexSellerSchema = z.object({
    sellerId: z.string(),
    sellerDefault: z.boolean().optional(),
    commertialOffer: vtexOfferSchema.nullish(),
});

export type VtexOffer = z.infer<typeof vtexOfferSchema>;
export type VtexSeller = z.infer<typeof vtexSellerSchema>;

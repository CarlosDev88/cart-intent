import { z } from "zod";

export const vtexImageSchema = z.object({
    imageUrl: z.string().min(1),
    imageLabel: z.string().nullish(),
    imageText: z.string().nullish(),
});

export type VtexImage = z.infer<typeof vtexImageSchema>;

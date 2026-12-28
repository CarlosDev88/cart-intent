import type { Request, Response } from "express";

import { searchQuerySchema } from "@cart-intent/shared";
import { searchService } from "../services/search.service.js";

export const searchController = {
    async search(req: Request, res: Response): Promise<void> {
        const result = searchQuerySchema.safeParse(req.query);

        if (!result.success) {
            res.status(400).json({
                error: {
                    code: "INVALID_SEARCH_QUERY",
                    message: "Invalid search parameters",
                },
            });

            return;
        }

        const response = await searchService.search(result.data);

        res.status(200).json(response);
    },
};
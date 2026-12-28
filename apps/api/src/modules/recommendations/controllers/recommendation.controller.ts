import type { Request, Response } from "express";

import {
    recommendationQuerySchema,
} from "@cart-intent/shared";

import {
    CartError,
} from "../../cart/services/cart.service.js";

import {
    recommendationService,
    RecommendationError,
} from "../services/recommendation.service.js";

export const recommendationController = {

    // Valida el contexto de compra recibido mediante
    // la URL y solicita las recomendaciones al servicio.

    async getRecommendations(
        req: Request,
        res: Response,
    ): Promise<void> {

        const result =
            recommendationQuerySchema.safeParse(req.query);

        if (!result.success) {
            res.status(400).json({
                error: {
                    code: "INVALID_RECOMMENDATION_QUERY",
                    message:
                        result.error.issues[0]?.message ??
                        "Invalid recommendation query",
                },
            });

            return;
        }

        try {
            const recommendations =
                await recommendationService.recommend(
                    result.data,
                );

            res.status(200).json(recommendations);

        } catch (error) {

            // Gestionamos los errores conocidos del contexto:
            // un producto inexistente o un carrito inexistente.

            if (
                error instanceof RecommendationError ||
                (
                    error instanceof CartError &&
                    error.code === "ORDER_FORM_NOT_FOUND"
                )
            ) {
                res.status(404).json({
                    error: {
                        code: error.code,
                        message: error.message,
                    },
                });

                return;
            }

            // Los errores inesperados se gestionan
            // mediante el middleware global de Express.

            throw error;
        }
    },
};
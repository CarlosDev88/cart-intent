import { Router } from "express";

import {
    recommendationController,
} from "../controllers/recommendation.controller.js";

export const recommendationRouter = Router();

// Devuelve productos complementarios según
// el carrito, el producto consultado o ambos.

recommendationRouter.get(
    "/",
    recommendationController.getRecommendations,
);
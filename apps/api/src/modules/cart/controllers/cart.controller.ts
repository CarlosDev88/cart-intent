import type { Request, Response } from "express";

import {
    orderFormParamsSchema,
    orderFormItemParamsSchema,
    updateOrderFormItemSchema,
} from "@cart-intent/shared";

import {
    cartService,
    CartError,
} from "../services/cart.service.js";

// Traduce los errores de negocio del carrito
// en respuestas HTTP sin involucrar al servicio.

const errorStatus: Record<CartError["code"], number> = {
    ORDER_FORM_NOT_FOUND: 404,
    SKU_NOT_FOUND: 404,
    SKU_UNAVAILABLE: 409,
    INSUFFICIENT_STOCK: 409,
};

function handleCartError(
    error: unknown,
    res: Response,
): void {

    if (!(error instanceof CartError)) {
        throw error;
    }

    res.status(errorStatus[error.code]).json({
        error: {
            code: error.code,
            message: error.message,
        },
    });
}

export const cartController = {

    // Crea un carrito vacío y devuelve su identificador.

    async create(
        _req: Request,
        res: Response,
    ): Promise<void> {

        const orderForm = await cartService.create();

        res.status(201).json(orderForm);
    },

    // Valida el UUID y recupera el carrito existente.

    async getById(
        req: Request,
        res: Response,
    ): Promise<void> {

        const result =
            orderFormParamsSchema.safeParse(req.params);

        if (!result.success) {
            res.status(400).json({
                error: {
                    code: "INVALID_ORDER_FORM_ID",
                    message: "Invalid order form UUID",
                },
            });

            return;
        }

        try {
            const orderForm = await cartService.getById(
                result.data.orderFormId,
            );

            res.status(200).json(orderForm);

        } catch (error) {
            handleCartError(error, res);
        }
    },

    // Valida los identificadores y la cantidad
    // utilizando los esquemas compartidos.
    // Delega las reglas comerciales al servicio.

    async setItemQuantity(
        req: Request,
        res: Response,
    ): Promise<void> {

        const params =
            orderFormItemParamsSchema.safeParse(req.params);

        if (!params.success) {
            res.status(400).json({
                error: {
                    code: "INVALID_CART_PARAMS",
                    message: "Invalid order form or SKU UUID",
                },
            });

            return;
        }

        const body =
            updateOrderFormItemSchema.safeParse(req.body);

        if (!body.success) {
            res.status(400).json({
                error: {
                    code: "INVALID_QUANTITY",
                    message:
                        body.error.issues[0]?.message ??
                        "Invalid quantity",
                },
            });

            return;
        }

        try {
            const orderForm =
                await cartService.setItemQuantity(
                    params.data.orderFormId,
                    params.data.skuId,
                    body.data.quantity,
                );

            res.status(200).json(orderForm);

        } catch (error) {
            handleCartError(error, res);
        }
    },
};
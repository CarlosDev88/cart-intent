import type { Request, Response } from "express";

import {
    productListQuerySchema,
    productIdParamsSchema,
} from "@cart-intent/shared";

import { productService } from "../services/product.service.js";

export const productController = {
    // Valida la paginación, consulta el servicio
    // y devuelve los productos de la página solicitada.
    // en el caso de no enviar una pagina en el esquema de ZOD se definio uno default que es 1
    // si no se envia devuelve los prodcutos del 1-20
    async getProducts(req: Request, res: Response): Promise<void> {
        const result = productListQuerySchema.safeParse(req.query);

        if (!result.success) {
            res.status(400).json({
                error: {
                    code: "INVALID_PAGE",
                    message: "Page must be an integer between 1 and 100000",
                },
            });

            return;
        }

        const products = await productService.getProducts(
            result.data.page,
        );

        res.status(200).json(products);
    },

    // Valida el UUID recibido por parámetros y consulta
    // el servicio para obtener el detalle del producto.
    async getProductById(
        req: Request,
        res: Response,
    ): Promise<void> {
        const result = productIdParamsSchema.safeParse(req.params);

        if (!result.success) {
            res.status(400).json({
                error: {
                    code: "INVALID_PRODUCT_ID",
                    message: "Invalid product UUID",
                },
            });

            return;
        }

        const product = await productService.getProductById(
            result.data.id,
        );

        if (!product) {
            res.status(404).json({
                error: {
                    code: "PRODUCT_NOT_FOUND",
                    message: "Product not found",
                },
            });

            return;
        }

        res.status(200).json(product);
    },
};
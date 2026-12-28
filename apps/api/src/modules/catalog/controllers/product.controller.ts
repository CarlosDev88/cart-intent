import type { Request, Response } from "express";

import {
    productListQuerySchema,
    productIdParamsSchema,
} from "@cart-intent/shared";

import { productService } from "../services/product.service.js";

export const productController = {
    // Valida la paginación y los filtros recibidos
    // en los parámetros de la URL, consulta el servicio
    // y devuelve los productos de la página solicitada.
    //
    // En caso de no enviar una página, el esquema de Zod
    // tiene un valor por defecto de 1, por lo que devuelve
    // los primeros 20 productos que cumplen los filtros.

    async getProducts(
        req: Request,
        res: Response,
    ): Promise<void> {
        const result = productListQuerySchema.safeParse(
            req.query,
        );

        if (!result.success) {
            const invalidPage = result.error.issues.some(
                (issue) => issue.path[0] === "page",
            );

            res.status(400).json({
                error: {
                    code: invalidPage
                        ? "INVALID_PAGE"
                        : "INVALID_FILTERS",

                    message: invalidPage
                        ? "Page must be an integer between 1 and 100000"
                        : result.error.issues[0]?.message
                        ?? "Invalid filters",
                },
            });

            return;
        }

        // Separamos la página de los filtros para que
        // el servicio pueda aplicar primero los filtros
        // y después realizar la paginación.

        const { page, ...filters } = result.data;

        const products = await productService.getProducts(
            page,
            filters,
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
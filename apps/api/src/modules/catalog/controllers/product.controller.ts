import type { Request, Response } from "express";

import {
    productListQuerySchema,
    productIdParamsSchema,
} from "@cart-intent/shared";

import { productService } from "../services/product.service.js";

export const productController = {

    // Valida los parámetros de paginación, filtros y ordenamiento
    // recibidos mediante la URL.
    //
    // Delega la lógica de negocio al servicio del catálogo
    // y devuelve los productos correspondientes a la página.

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

            const invalidSort = result.error.issues.some(
                (issue) => issue.path[0] === "sort",
            );

            const code = invalidPage
                ? "INVALID_PAGE"
                : invalidSort
                    ? "INVALID_SORT"
                    : "INVALID_FILTERS";

            const message = invalidPage
                ? "Page must be an integer between 1 and 100000"
                : invalidSort
                    ? "Sort must be one of: default, price-asc, price-desc, name-asc, name-desc"
                    : result.error.issues[0]?.message
                    ?? "Invalid filters";

            res.status(400).json({
                error: {
                    code,
                    message,
                },
            });

            return;
        }

        // Separamos la paginación y el ordenamiento de los
        // filtros para mantener independientes sus responsabilidades.

        const {
            page,
            sort = "default",
            ...filters
        } = result.data;

        const products = await productService.getProducts(
            page,
            filters,
            sort,
        );

        res.status(200).json(products);
    },

    // Valida el UUID recibido por parámetros y consulta
    // el servicio para obtener el detalle del producto.

    async getProductById(
        req: Request,
        res: Response,
    ): Promise<void> {
        const result = productIdParamsSchema.safeParse(
            req.params,
        );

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
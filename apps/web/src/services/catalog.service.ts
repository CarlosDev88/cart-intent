import {
    productListResponseSchema,
    productDetailSchema,
    type ProductListResponse,
    type ProductDetail,
    type FilterQuery,
    type ProductSort,
} from "@cart-intent/shared";

import { apiClient } from "./api-client";
import { writeFilterParams } from "../utils/filterParams";

// Centraliza las consultas del catálogo y del detalle.
// Las respuestas se validan mediante los esquemas compartidos.

export const catalogService = {

    getProducts(
        page: number,
        signal?: AbortSignal,
        filters: FilterQuery = {},
        sort: ProductSort = "default",
    ): Promise<ProductListResponse> {
        const params = writeFilterParams(
            filters,
            new URLSearchParams({
                page: String(page),
            }),
        );

        if (sort !== "default") {
            params.set("sort", sort);
        }

        return apiClient.get(
            `/products?${params.toString()}`,
            productListResponseSchema,
            signal,
        );
    },

    // Recupera el detalle completo del producto,
    // incluyendo sus SKU, imágenes y especificaciones.

    getProductById(
        id: string,
        signal?: AbortSignal,
    ): Promise<ProductDetail> {
        return apiClient.get(
            `/products/${encodeURIComponent(id)}`,
            productDetailSchema,
            signal,
        );
    },
};
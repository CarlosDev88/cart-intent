import {
    orderFormSchema,
    orderFormParamsSchema,
    orderFormItemParamsSchema,
    updateOrderFormItemSchema,
    type OrderForm,
} from "@cart-intent/shared";

import { apiClient } from "./api-client";

// Centraliza las operaciones HTTP del carrito.
//
// Valida las solicitudes y respuestas utilizando
// los mismos contratos compartidos con el backend.
//
// Las cantidades son absolutas.
// Una cantidad de cero elimina el SKU del carrito.

export const cartService = {
    create(
        signal?: AbortSignal,
    ): Promise<OrderForm> {
        return apiClient.post(
            "/cart",
            orderFormSchema,
            undefined,
            signal,
        );
    },

    getById(
        orderFormId: string,
        signal?: AbortSignal,
    ): Promise<OrderForm> {
        const params = orderFormParamsSchema.parse({
            orderFormId,
        });

        return apiClient.get(
            `/cart/${params.orderFormId}`,
            orderFormSchema,
            signal,
        );
    },

    setItemQuantity(
        orderFormId: string,
        skuId: string,
        quantity: number,
        signal?: AbortSignal,
    ): Promise<OrderForm> {
        const params = orderFormItemParamsSchema.parse({
            orderFormId,
            skuId,
        });

        const body = updateOrderFormItemSchema.parse({
            quantity,
        });

        return apiClient.patch(
            `/cart/${params.orderFormId}/items/${params.skuId}`,
            orderFormSchema,
            body,
            signal,
        );
    },
};
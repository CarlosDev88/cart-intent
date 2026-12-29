import { useRef } from "react";

import {
    useMutation,
    useQueryClient,
} from "@tanstack/react-query";

import {
    updateOrderFormItemSchema,
    type OrderForm,
} from "@cart-intent/shared";

import { cartService } from "../services/cart.service";
import { cartKeys } from "../queries/cart.keys";

import {
    recommendationKeys,
} from "../queries/recommendation.keys";

import {
    applyOptimisticQuantity,
    type CartItemSeed,
} from "../utils/cartOptimistic";

export interface CartMutationInput {
    orderFormId: string | null;
    skuId: string;
    quantity: number;
    newItem?: CartItemSeed;
}

interface UseCartMutationOptions {
    onCreated: (orderFormId: string) => void;
}

// Centraliza las mutaciones del carrito.
//
// Conserva un snapshot antes de actualizar la caché.
// Si el backend rechaza el cambio, restaura dicho snapshot.
//
// El resultado confirmado reemplaza siempre los datos
// optimistas para mantener coherencia con el servidor.
//
// Las recomendaciones se recalculan únicamente después
// de confirmar los cambios comerciales del carrito.

export function useCartMutation({
    onCreated,
}: UseCartMutationOptions) {
    const queryClient = useQueryClient();

    // Evita ejecutar mutaciones simultáneas.

    const locked = useRef(false);

    const mutation = useMutation<
        OrderForm,
        Error,
        CartMutationInput
    >({
        mutationKey: ["cart", "mutation"],

        retry: false,

        mutationFn: async ({
            orderFormId,
            skuId,
            quantity,
            newItem,
        }): Promise<OrderForm> => {
            updateOrderFormItemSchema.parse({
                quantity,
            });

            let currentId = orderFormId;

            // Cancelamos las recomendaciones que todavía
            // pertenecen al contexto comercial anterior.
            //
            // Esto incluye las recomendaciones de una PDP
            // cuando todavía no se ha creado el carrito.

            await queryClient.cancelQueries({
                queryKey: recommendationKeys.forCart(
                    orderFormId,
                ),
            });

            // Creamos el carrito únicamente cuando
            // todavía no existe un OrderForm.

            if (!currentId) {
                const created = await cartService.create();

                currentId = created.orderFormId;

                queryClient.setQueryData<OrderForm>(
                    cartKeys.detail(currentId),
                    created,
                );

                // El proveedor actualizará la URL.

                onCreated(currentId);
            }

            const activeId: string = currentId;

            const queryKey = cartKeys.detail(activeId);

            const recommendationKey =
                recommendationKeys.forCart(activeId);

            // Cancelamos consultas anteriores para evitar
            // sobrescribir las modificaciones optimistas.
            //
            // También evitamos utilizar recomendaciones
            // calculadas con cantidades anteriores.

            await Promise.all([
                queryClient.cancelQueries({
                    queryKey,
                    exact: true,
                }),

                queryClient.cancelQueries({
                    queryKey: recommendationKey,
                }),
            ]);

            // Recuperamos el estado anterior.
            // Si no existe en caché, consultamos el backend.

            const previous: OrderForm =
                queryClient.getQueryData<OrderForm>(
                    queryKey,
                ) ??
                await cartService.getById(activeId);

            // Actualizamos inmediatamente las cantidades
            // y totales compartidos por todas las vistas.

            const optimistic: OrderForm =
                applyOptimisticQuantity(
                    previous,
                    skuId,
                    quantity,
                    newItem,
                );

            queryClient.setQueryData<OrderForm>(
                queryKey,
                optimistic,
            );

            try {
                const confirmed =
                    await cartService.setItemQuantity(
                        activeId,
                        skuId,
                        quantity,
                    );

                // El servidor es la fuente de verdad
                // para precios, stock y cantidades.

                queryClient.setQueryData<OrderForm>(
                    queryKey,
                    confirmed,
                );

                // Recalculamos las recomendaciones activas
                // después de confirmar la modificación.
                //
                // Las consultas inactivas quedan invalidadas
                // hasta que vuelvan a habilitarse.
                //
                // Esto mantiene sincronizadas las sugerencias
                // de la PDP y del minicart.

                void queryClient.invalidateQueries({
                    queryKey: recommendationKey,
                    refetchType: "active",
                });

                return confirmed;
            } catch (error) {
                // Rollback: restauramos exactamente
                // el estado anterior a la mutación.

                queryClient.setQueryData<OrderForm>(
                    queryKey,
                    previous,
                );

                // Marcamos los datos del carrito como
                // obsoletos para reconciliarlos después.

                void queryClient.invalidateQueries({
                    queryKey,
                    exact: true,
                    refetchType: "none",
                });

                // No reemplazamos las recomendaciones
                // confirmadas por resultados optimistas.

                throw error;
            }
        },
    });

    // Todas las vistas utilizarán esta misma operación.

    async function setQuantity(
        input: CartMutationInput,
    ): Promise<OrderForm | undefined> {
        if (locked.current) {
            return undefined;
        }

        // No creamos un carrito para eliminar un SKU.

        if (
            !input.orderFormId &&
            input.quantity === 0
        ) {
            return undefined;
        }

        locked.current = true;

        try {
            return await mutation.mutateAsync(input);
        } catch {
            // El error permanece disponible para que
            // el proveedor pueda informar al usuario.

            return undefined;
        } finally {
            locked.current = false;
        }
    }

    return {
        setQuantity,
        isPending: mutation.isPending,
        error: mutation.error,
        reset: mutation.reset,
    };
}
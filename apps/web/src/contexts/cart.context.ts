import { createContext } from "react";

import type { OrderForm } from "@cart-intent/shared";

import type { CartItemSeed } from "../utils/cartOptimistic";

// Contrato compartido por todos los consumidores
// del carrito dentro de la aplicación.

export interface CartContextValue {
    orderFormId: string | null;
    orderForm: OrderForm | undefined;

    isOpen: boolean;
    isLoading: boolean;
    isMutating: boolean;
    hasLoadError: boolean;

    error: string | null;

    openCart: () => void;
    closeCart: () => void;

    clearError: () => void;
    refreshCart: () => void;

    addItem: (
        skuId: string,
        quantity?: number,
        newItem?: CartItemSeed,
    ) => Promise<boolean>;

    setQuantity: (
        skuId: string,
        quantity: number,
        newItem?: CartItemSeed,
    ) => Promise<boolean>;
}

export const CartContext =
    createContext<CartContextValue | null>(null);
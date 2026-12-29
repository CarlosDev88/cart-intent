import { useContext } from "react";

import { CartContext } from "../contexts/cart.context";

// Expone el estado y las operaciones del carrito
// sin acoplar los componentes a React Query o a la API.

export function useCart() {
    const context = useContext(CartContext);

    if (!context) {
        throw new Error(
            "useCart debe utilizarse dentro de CartProvider.",
        );
    }

    return context;
}
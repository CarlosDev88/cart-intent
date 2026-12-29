import type { ReactElement } from "react";

import { render } from "@testing-library/react";

import { CartContext } from "../contexts/cart.context";

import {
    createCartContext,
} from "./fixtures/cart-context.fixture";

import type {
    CartContextValue,
} from "../contexts/cart.context";

// Permite probar componentes consumidores del carrito
// sin ejecutar consultas o mutaciones remotas.

export function renderWithCartContext(
    component: ReactElement,
    overrides: Partial<CartContextValue> = {},
) {
    const context = createCartContext(overrides);

    return render(
        <CartContext.Provider value={context}>
            {component}
        </CartContext.Provider>,
    );
}

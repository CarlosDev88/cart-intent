import type { ComponentProps } from "react";

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { CartItem } from "./CartItem";
import { CartContext } from "../../../contexts/cart.context";

import {
    createCartItem,
    orderFormId,
    productId,
    skuId,
} from "../../../test/fixtures/cart.fixture";

import {
    createCartContext,
} from "../../../test/fixtures/cart-context.fixture";

type Props = ComponentProps<typeof CartItem>;

function setup(overrides: Partial<Props> = {}) {
    const onQuantityChange = vi.fn();
    const context = createCartContext();

    render(
        <MemoryRouter
            initialEntries={[`/?orderFormId=${orderFormId}`]}
        >
            <CartContext.Provider value={context}>
                <CartItem
                    item={createCartItem()}
                    messages={[]}
                    onQuantityChange={onQuantityChange}
                    {...overrides}
                />
            </CartContext.Provider>
        </MemoryRouter>,
    );

    return {
        context,
        onQuantityChange,
        user: userEvent.setup(),
    };
}

describe("CartItem", () => {
    it("renders product information and selected variant", () => {
        setup();

        expect(
            screen.getByRole("heading", {
                name: "Arroz Diana",
            }),
        ).toBeInTheDocument();

        expect(
            screen.getByText("Presentación 1000 g"),
        ).toBeInTheDocument();

        expect(screen.getByRole("spinbutton")).toHaveValue(2);
        expect(screen.getByText("Subtotal")).toBeInTheDocument();
    });

    it("renders unit price, previous price and line subtotal", () => {
        setup();

        expect(
            screen.getByText(/5[.,\s]?000/),
        ).toBeInTheDocument();

        expect(
            screen.getByText(/6[.,\s]?000/),
        ).toBeInTheDocument();

        expect(
            screen.getByText(/10[.,\s]?000/),
        ).toBeInTheDocument();
    });

    it.each([
        "Arroz Diana",
        "Ver detalle de Arroz Diana",
    ])("links %s to the product detail and closes the cart", async (name) => {
        const { user, context } = setup();

        const link = screen.getByRole("link", {
            name,
        });

        expect(link).toHaveAttribute(
            "href",
            `/producto/${productId}?orderFormId=${orderFormId}`,
        );

        await user.click(link);

        expect(context.closeCart).toHaveBeenCalledTimes(1);
    });

    it("requests removal through the trash button", async () => {
        const { user, onQuantityChange } = setup();

        await user.click(
            screen.getByRole("button", {
                name: "Eliminar Arroz Diana, Presentación 1000 g",
            }),
        );

        expect(onQuantityChange).toHaveBeenCalledWith(0);
    });

    it("reports unavailable products", () => {
        setup({
            item: createCartItem({ available: false }),
            messages: [{
                skuId,
                code: "SKU_UNAVAILABLE",
                message: "Producto no disponible",
            }],
        });

        expect(
            screen.getByText("Producto no disponible"),
        ).toBeInTheDocument();
    });

    it("reports products without inventory", () => {
        setup({
            item: createCartItem({
                stock: 0,
                available: false,
            }),
        });

        expect(screen.getByText("Agotado")).toBeInTheDocument();
    });

    it("reports insufficient stock", () => {
        setup({
            item: createCartItem({
                quantity: 5,
                stock: 2,
                available: false,
            }),
        });

        expect(
            screen.getByText("Solo hay 2 unidades disponibles."),
        ).toBeInTheDocument();
    });

    it("disables modifying and removing items during mutations", () => {
        setup({ disabled: true });

        for (const button of screen.getAllByRole("button")) {
            expect(button).toBeDisabled();
        }

        expect(screen.getByRole("spinbutton")).toBeDisabled();
    });
});

import type { ComponentProps } from "react";

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CartQuantitySelector } from "./CartQuantitySelector";

import {
    createCartItem,
    skuId,
    otherSkuId,
} from "../../../test/fixtures/cart.fixture";

type Props = ComponentProps<typeof CartQuantitySelector>;

function setup(overrides: Partial<Props> = {}) {
    const onQuantityChange = vi.fn();

    const props: Props = {
        item: createCartItem(),
        messages: [],
        onQuantityChange,
        ...overrides,
    };

    return {
        ...render(<CartQuantitySelector {...props} />),
        props,
        onQuantityChange,
        user: userEvent.setup(),
    };
}

describe("CartQuantitySelector", () => {
    it("displays the quantity from the order form", () => {
        setup();

        expect(
            screen.getByRole("spinbutton", { name: "Cantidad" }),
        ).toHaveValue(2);

        expect(
            screen.getByRole("spinbutton"),
        ).toHaveAttribute("readonly");
    });

    it("requests an absolute incremented quantity", async () => {
        const { user, onQuantityChange } = setup();

        await user.click(
            screen.getByRole("button", {
                name: "Aumentar cantidad",
            }),
        );

        expect(onQuantityChange).toHaveBeenCalledWith(3);
    });

    it("requests an absolute decremented quantity", async () => {
        const { user, onQuantityChange } = setup();

        await user.click(
            screen.getByRole("button", {
                name: "Disminuir cantidad",
            }),
        );

        expect(onQuantityChange).toHaveBeenCalledWith(1);
    });

    it("requests removal when decrementing the last unit", async () => {
        const { user, onQuantityChange } = setup({
            item: createCartItem({ quantity: 1 }),
        });

        await user.click(
            screen.getByRole("button", {
                name: "Disminuir cantidad",
            }),
        );

        expect(onQuantityChange).toHaveBeenCalledWith(0);
    });

    it("disables increments at the inventory limit", () => {
        setup({
            item: createCartItem({
                quantity: 5,
                stock: 5,
            }),
        });

        expect(
            screen.getByRole("button", {
                name: "Aumentar cantidad",
            }),
        ).toBeDisabled();
    });

    it("reduces quantities to the new available inventory", async () => {
        const { user, onQuantityChange } = setup({
            item: createCartItem({
                quantity: 5,
                stock: 2,
                available: false,
            }),
        });

        expect(
            screen.getByRole("button", {
                name: "Aumentar cantidad",
            }),
        ).toBeDisabled();

        await user.click(
            screen.getByRole("button", {
                name: "Disminuir cantidad",
            }),
        );

        expect(onQuantityChange).toHaveBeenCalledWith(2);
    });

    it("allows explicitly removing an unavailable SKU", async () => {
        const { user, onQuantityChange } = setup({
            item: createCartItem({ available: false }),
            messages: [{
                skuId,
                code: "SKU_UNAVAILABLE",
                message: "Producto no disponible",
            }],
        });

        expect(
            screen.getByRole("button", {
                name: "Aumentar cantidad",
            }),
        ).toBeDisabled();

        expect(
            screen.getByRole("button", {
                name: "Disminuir cantidad",
            }),
        ).toBeDisabled();

        await user.click(
            screen.getByRole("button", {
                name: "Eliminar del carrito",
            }),
        );

        expect(onQuantityChange).toHaveBeenCalledWith(0);
    });

    it("ignores availability messages belonging to other SKUs", () => {
        setup({
            messages: [{
                skuId: otherSkuId,
                code: "SKU_UNAVAILABLE",
                message: "Producto no disponible",
            }],
        });

        expect(
            screen.getByRole("button", {
                name: "Aumentar cantidad",
            }),
        ).toBeEnabled();
    });

    it("disables all quantity controls during mutations", () => {
        setup({ disabled: true });

        expect(screen.getByRole("spinbutton")).toBeDisabled();

        for (const button of screen.getAllByRole("button")) {
            expect(button).toBeDisabled();
        }
    });

    it("does not display a duplicated removal action when hidden", () => {
        setup({
            item: createCartItem({
                stock: 0,
                available: false,
            }),
            showRemoveAction: false,
        });

        expect(
            screen.queryByRole("button", {
                name: "Eliminar del carrito",
            }),
        ).not.toBeInTheDocument();
    });

    it("updates the displayed quantity when the order form changes", () => {
        const { props, rerender } = setup();

        rerender(
            <CartQuantitySelector
                {...props}
                item={createCartItem({ quantity: 7 })}
            />,
        );

        expect(screen.getByRole("spinbutton")).toHaveValue(7);
    });
});

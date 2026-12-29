import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CartButton } from "./CartButton";

describe("CartButton", () => {
    it("renders the empty cart counter", () => {
        render(
            <CartButton
                totalQuantity={0}
                isOpen={false}
                onClick={vi.fn()}
            />,
        );

        const button = screen.getByRole("button", {
            name: "Carrito, 0 unidades",
        });

        expect(button).toHaveTextContent("0");
        expect(button).toHaveAttribute("aria-haspopup", "dialog");
        expect(button).toHaveAttribute("aria-expanded", "false");
    });

    it("renders the total number of units", () => {
        render(
            <CartButton
                totalQuantity={7}
                isOpen={false}
                onClick={vi.fn()}
            />,
        );

        expect(
            screen.getByRole("button", {
                name: "Carrito, 7 unidades",
            }),
        ).toHaveTextContent("7");
    });

    it("reflects changes in quantity and expanded state", () => {
        const onClick = vi.fn();

        const { rerender } = render(
            <CartButton
                totalQuantity={1}
                isOpen={false}
                onClick={onClick}
            />,
        );

        rerender(
            <CartButton
                totalQuantity={5}
                isOpen
                onClick={onClick}
            />,
        );

        expect(
            screen.getByRole("button", {
                name: "Carrito, 5 unidades",
            }),
        ).toHaveAttribute("aria-expanded", "true");
    });

    it("requests opening the cart when clicked", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        render(
            <CartButton
                totalQuantity={0}
                isOpen={false}
                onClick={onClick}
            />,
        );

        await user.click(screen.getByRole("button"));

        expect(onClick).toHaveBeenCalledTimes(1);
    });
});

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CartSummary } from "./CartSummary";

describe("CartSummary", () => {
    it("displays the total quantity and subtotal", () => {
        render(
            <CartSummary
                value={25000}
                totalQuantity={5}
                hasUnavailableItems={false}
                onContinueShopping={vi.fn()}
            />,
        );

        expect(
            screen.getByText("Total de unidades"),
        ).toBeInTheDocument();

        expect(screen.getByText("5")).toBeInTheDocument();
        expect(screen.getByText("Subtotal")).toBeInTheDocument();

        expect(
            screen.getByText(/25[.,\s]?000/),
        ).toBeInTheDocument();
    });

    it("displays zero totals for an empty cart", () => {
        render(
            <CartSummary
                value={0}
                totalQuantity={0}
                hasUnavailableItems={false}
                onContinueShopping={vi.fn()}
            />,
        );

        expect(screen.getByText("0", { exact: true }))
            .toBeInTheDocument();

        expect(screen.getByText("Subtotal")).toBeInTheDocument();
    });

    it("labels totals as estimated when items are unavailable", () => {
        render(
            <CartSummary
                value={25000}
                totalQuantity={5}
                hasUnavailableItems
                onContinueShopping={vi.fn()}
            />,
        );

        expect(
            screen.getByText("Subtotal estimado"),
        ).toBeInTheDocument();
    });

    it("announces changes to commercial totals", () => {
        render(
            <CartSummary
                value={25000}
                totalQuantity={5}
                hasUnavailableItems={false}
                onContinueShopping={vi.fn()}
            />,
        );

        expect(
            screen.getByText("Subtotal").parentElement,
        ).toHaveAttribute("aria-live", "polite");
    });

    it("requests closing the cart when continuing shopping", async () => {
        const user = userEvent.setup();
        const onContinueShopping = vi.fn();

        render(
            <CartSummary
                value={25000}
                totalQuantity={5}
                hasUnavailableItems={false}
                onContinueShopping={onContinueShopping}
            />,
        );

        await user.click(
            screen.getByRole("button", {
                name: "Seguir comprando",
            }),
        );

        expect(onContinueShopping).toHaveBeenCalledTimes(1);
    });
});

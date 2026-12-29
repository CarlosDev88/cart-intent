import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
    MemoryRouter,
    useLocation,
} from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { CartLink } from "./CartLink";

import {
    orderFormId,
    otherOrderFormId,
    productId,
} from "../../../test/fixtures/cart.fixture";

describe("CartLink", () => {
    it("renders a normal link when no cart exists", () => {
        render(
            <MemoryRouter>
                <CartLink to="/s?q=arroz">
                    Productos
                </CartLink>
            </MemoryRouter>,
        );

        expect(
            screen.getByRole("link", { name: "Productos" }),
        ).toHaveAttribute("href", "/s?q=arroz");
    });

    it("preserves the active cart identifier", () => {
        render(
            <MemoryRouter
                initialEntries={[`/?orderFormId=${orderFormId}`]}
            >
                <CartLink to={`/producto/${productId}`}>
                    Producto
                </CartLink>
            </MemoryRouter>,
        );

        expect(
            screen.getByRole("link", { name: "Producto" }),
        ).toHaveAttribute(
            "href",
            `/producto/${productId}?orderFormId=${orderFormId}`,
        );
    });

    it("preserves destination filters and sorting", () => {
        render(
            <MemoryRouter
                initialEntries={[`/?orderFormId=${orderFormId}`]}
            >
                <CartLink to="/?dept=supermercado&sort=price-asc">
                    Supermercado
                </CartLink>
            </MemoryRouter>,
        );

        const href = screen.getByRole("link")
            .getAttribute("href") ?? "";

        const url = new URL(href, "https://example.test");

        expect(url.searchParams.get("dept")).toBe(
            "supermercado",
        );
        expect(url.searchParams.get("sort")).toBe(
            "price-asc",
        );
        expect(url.searchParams.get("orderFormId")).toBe(
            orderFormId,
        );
    });

    it("replaces outdated identifiers in destination links", () => {
        render(
            <MemoryRouter
                initialEntries={[`/?orderFormId=${orderFormId}`]}
            >
                <CartLink
                    to={`/?orderFormId=${otherOrderFormId}`}
                >
                    Inicio
                </CartLink>
            </MemoryRouter>,
        );

        expect(screen.getByRole("link")).toHaveAttribute(
            "href",
            `/?orderFormId=${orderFormId}`,
        );
    });

    it("forwards click handlers and navigates with the cart identifier", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        function CurrentLocation() {
            const location = useLocation();

            return (
                <output>
                    {location.pathname}{location.search}
                </output>
            );
        }

        render(
            <MemoryRouter
                initialEntries={[`/?orderFormId=${orderFormId}`]}
            >
                <CartLink
                    to={`/producto/${productId}`}
                    onClick={onClick}
                >
                    Producto
                </CartLink>

                <CurrentLocation />
            </MemoryRouter>,
        );

        await user.click(screen.getByRole("link"));

        expect(onClick).toHaveBeenCalledTimes(1);

        expect(
            screen.getByText(
                `/producto/${productId}?orderFormId=${orderFormId}`,
            ),
        ).toBeInTheDocument();
    });
});

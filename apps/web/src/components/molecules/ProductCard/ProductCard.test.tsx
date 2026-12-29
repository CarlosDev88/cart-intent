import { renderWithCartContext as render } from "../../../test/renderWithCartContext";
import { afterEach, describe, expect, it } from "vitest";

import {
    cleanup,
    screen,
} from "@testing-library/react";

import { MemoryRouter } from "react-router-dom";

import { createProduct } from "../../../test/fixtures/catalog.fixture";

import { ProductCard } from "./ProductCard";

afterEach(cleanup);

function renderProduct(
    product = createProduct(),
) {
    return render(
        <MemoryRouter>
            <ProductCard product={product} />
        </MemoryRouter>,
    );
}

describe("ProductCard", () => {
    it("renders the product information", () => {
        renderProduct();

        expect(
            screen.getByRole("heading", {
                name: "Arroz Diana 500 G",
            }),
        ).toBeInTheDocument();

        expect(
            screen.getByText("Diana · Despensa"),
        ).toBeInTheDocument();

        expect(
            screen.getByText(/2\.100/),
        ).toBeInTheDocument();
    });

    it("links to the product detail page", () => {
        const product = createProduct();

        renderProduct(product);

        expect(
            screen.getByRole("link"),
        ).toHaveAttribute(
            "href",
            `/producto/${product.id}`,
        );
    });

    it("displays the previous price when discounted", () => {
        renderProduct(
            createProduct({
                price: 2100,
                listPrice: 3000,
            }),
        );

        expect(
            screen.getByText(/2\.100/),
        ).toBeInTheDocument();

        expect(
            screen.getByText(/3\.000/),
        ).toBeInTheDocument();
    });

    it("does not repeat the price without a discount", () => {
        renderProduct();

        expect(
            screen.getAllByText(/2\.100/),
        ).toHaveLength(1);
    });

    it("marks unavailable products as sold out", () => {
        renderProduct(
            createProduct({
                available: false,
                defaultSkuId: null,
            }),
        );

        expect(
            screen.getByText("Agotado"),
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", {
                name: "Producto agotado",
            }),
        ).toBeDisabled();
    });

    it("enables the cart action for available products", () => {
        renderProduct();

        expect(
            screen.getByRole("button", {
                name: "Agregar al carrito",
            }),
        ).toBeEnabled();
    });

    it("handles products without a brand", () => {
        renderProduct(
            createProduct({ brand: null }),
        );

        expect(
            screen.getByText("Despensa"),
        ).toBeInTheDocument();
    });
});

describe("ProductCard presentation modes", () => {
    it.each(["grid", "list"] as const)(
        "preserves product information and navigation in %s view",
        (view) => {
            const product = createProduct();

            render(
                <MemoryRouter>
                    <ProductCard product={product} view={view} />
                </MemoryRouter>,
            );

            expect(
                screen.getByRole("heading", {
                    name: product.name,
                }),
            ).toBeInTheDocument();

            expect(
                screen.getByRole("link"),
            ).toHaveAttribute(
                "href",
                `/producto/${product.id}`,
            );

            expect(
                screen.getByRole("button", {
                    name: "Agregar al carrito",
                }),
            ).toBeEnabled();
        },
    );
});

import { renderWithCartContext as render } from "../../../test/renderWithCartContext";
import { afterEach, describe, expect, it } from "vitest";

import {
    cleanup,
    screen,
} from "@testing-library/react";

import { MemoryRouter } from "react-router-dom";

import { createProduct } from "../../../test/fixtures/catalog.fixture";

import { ProductGrid } from "./ProductGrid";

afterEach(cleanup);

describe("ProductGrid", () => {
    it("renders all received products", () => {
        const products = [
            createProduct(),
            createProduct({
                id: "55555555-5555-4555-8555-555555555555",
                name: "Leche Latti",
            }),
        ];

        render(
            <MemoryRouter>
                <ProductGrid products={products} />
            </MemoryRouter>,
        );

        expect(
            screen.getAllByRole("listitem"),
        ).toHaveLength(2);

        expect(
            screen.getByRole("heading", {
                name: "Leche Latti",
            }),
        ).toBeInTheDocument();
    });

    it("renders no cards for an empty list", () => {
        render(
            <MemoryRouter>
                <ProductGrid products={[]} />
            </MemoryRouter>,
        );

        expect(
            screen.queryAllByRole("listitem"),
        ).toHaveLength(0);
    });
});

describe("ProductGrid presentation modes", () => {
    it.each(["grid", "list"] as const)(
        "preserves the received product order in %s view",
        (view) => {
            const products = [
                createProduct({ name: "Zanahoria" }),
                createProduct({
                    id: "55555555-5555-4555-8555-555555555555",
                    name: "Arroz",
                }),
            ];

            render(
                <MemoryRouter>
                    <ProductGrid
                        products={products}
                        view={view}
                    />
                </MemoryRouter>,
            );

            expect(
                screen.getAllByRole("heading").map(
                    (heading) => heading.textContent,
                ),
            ).toEqual(["Zanahoria", "Arroz"]);

            expect(
                screen.getAllByRole("listitem"),
            ).toHaveLength(2);
        },
    );
});

import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import { AppRouter } from "./AppRouter";

afterEach(cleanup);

function renderRoute(path: string) {
    return render(
        <MemoryRouter initialEntries={[path]}>
            <AppRouter />
        </MemoryRouter>,
    );
}

describe("Application router", () => {
    it("renders the product listing on the homepage", () => {
        renderRoute("/");

        expect(
            screen.getByRole("heading", {
                name: "Todos los productos",
            }),
        ).toBeInTheDocument();
    });

    it("renders the listing on the search route", () => {
        renderRoute("/s?q=arroz&page=2");

        expect(
            screen.getByRole("heading", {
                name: "Todos los productos",
            }),
        ).toBeInTheDocument();
    });

    it("renders the product detail route", () => {
        renderRoute(
            "/producto/11111111-1111-4111-8111-111111111111",
        );

        expect(
            screen.getByRole("heading", {
                name: "Detalle del producto",
            }),
        ).toBeInTheDocument();
    });

    it("renders the not found page for unknown routes", () => {
        renderRoute("/unknown-page");

        expect(
            screen.getByRole("heading", {
                name: "Página no encontrada",
            }),
        ).toBeInTheDocument();
    });

    it("allows returning from the not found page to the catalog", async () => {
        const user = userEvent.setup();

        renderRoute("/unknown-page");

        await user.click(
            screen.getByRole("link", {
                name: "Volver al catálogo",
            }),
        );

        expect(
            screen.getByRole("heading", {
                name: "Todos los productos",
            }),
        ).toBeInTheDocument();
    });
});
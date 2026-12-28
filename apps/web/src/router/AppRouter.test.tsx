import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    cleanup,
    render,
    screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { MemoryRouter } from "react-router-dom";

import {
    QueryClient,
    QueryClientProvider,
} from "@tanstack/react-query";

import { catalogService } from "../services/catalog.service";

import { createProductPage } from "../test/fixtures/catalog.fixture";

import { AppRouter } from "./AppRouter";

beforeEach(() => {
    vi.spyOn(catalogService, "getProducts")
        .mockImplementation(async (page) =>
            createProductPage(page),
        );
});

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

// La PLP necesita React Query para consultar el catálogo.
// Añadimos un proveedor aislado para cada prueba del router.

function renderRoute(path: string) {
    const queryClient = new QueryClient({
        defaultOptions: {
            queries: {
                retry: false,
                gcTime: 0,
            },
        },
    });

    return render(
        <MemoryRouter initialEntries={[path]}>
            <QueryClientProvider client={queryClient}>
                <AppRouter />
            </QueryClientProvider>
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

    it("navigates from a product card to the detail page", async () => {
        const user = userEvent.setup();

        renderRoute("/");

        await user.click(
            await screen.findByRole("link", {
                name: /Arroz Diana 500 G/,
            }),
        );

        expect(
            screen.getByRole("heading", {
                name: "Detalle del producto",
            }),
        ).toBeInTheDocument();
    });
});

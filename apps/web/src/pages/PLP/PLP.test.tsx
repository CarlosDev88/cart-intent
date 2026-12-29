import { CartProvider } from "../../contexts/CartProvider";
import {
    afterEach,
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

import {
    MemoryRouter,
    useLocation,
} from "react-router-dom";

import {
    QueryClient,
    QueryClientProvider,
} from "@tanstack/react-query";

import type { ProductListResponse } from "@cart-intent/shared";

import { catalogService } from "../../services/catalog.service";

import {
    createProduct,
    createProductPage,
} from "../../test/fixtures/catalog.fixture";

import { PLP } from "./PLP";

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

// Cada prueba tiene una caché independiente.
// Observamos la URL para comprobar la paginación.

function LocationProbe() {
    return (
        <output aria-label="URL actual">
            {useLocation().search}
        </output>
    );
}

function renderPage(path = "/") {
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
                <CartProvider>
                    <PLP />
                    <LocationProbe />
                </CartProvider>
            </QueryClientProvider>
        </MemoryRouter>,
    );
}

describe("Product listing page", () => {
    it("displays the loading state", () => {
        vi.spyOn(catalogService, "getProducts")
            .mockImplementation(
                () => new Promise<ProductListResponse>(() => {}),
            );

        renderPage();

        expect(
            screen.getByText("Cargando productos"),
        ).toBeInTheDocument();
    });

    it("displays the products and total results", async () => {
        vi.spyOn(catalogService, "getProducts")
            .mockResolvedValue(createProductPage());

        renderPage();

        expect(
            await screen.findByRole("heading", {
                name: "Arroz Diana 500 G",
            }),
        ).toBeInTheDocument();

        expect(
            screen.getByText("500 resultados"),
        ).toBeInTheDocument();

        expect(
            screen.getByText("Página 1 de 25"),
        ).toBeInTheDocument();
    });

    it("requests the page indicated in the URL", async () => {
        const getProducts = vi.spyOn(
            catalogService,
            "getProducts",
        ).mockResolvedValue(createProductPage(3));

        renderPage("/?page=3");

        expect(
            await screen.findByText("Página 3 de 25"),
        ).toBeInTheDocument();

        expect(getProducts).toHaveBeenCalledWith(
            3,
            expect.anything(),
            expect.any(Object),
            "default",
        );
    });

    it("updates the products and URL when changing pages", async () => {
        const user = userEvent.setup();

        vi.spyOn(catalogService, "getProducts")
            .mockImplementation(async (page) =>
                createProductPage(page, [
                    createProduct({
                        name: `Producto página ${page}`,
                    }),
                ]),
            );

        renderPage();

        await screen.findByRole("heading", {
            name: "Producto página 1",
        });

        await user.click(
            screen.getByRole("button", {
                name: "Siguiente",
            }),
        );

        expect(
            await screen.findByRole("heading", {
                name: "Producto página 2",
            }),
        ).toBeInTheDocument();

        expect(
            screen.getByLabelText("URL actual"),
        ).toHaveTextContent("?page=2");

        expect(
            screen.queryByRole("heading", {
                name: "Producto página 1",
            }),
        ).not.toBeInTheDocument();
    });

    it("displays the empty state", async () => {
        vi.spyOn(catalogService, "getProducts")
            .mockResolvedValue(
                createProductPage(1, [], 0),
            );

        renderPage();

        expect(
            await screen.findByText(
                "No se encontraron productos",
            ),
        ).toBeInTheDocument();
    });

    it("allows returning from an unavailable page", async () => {
        const user = userEvent.setup();

        vi.spyOn(catalogService, "getProducts")
            .mockImplementation(async (page) =>
                page === 26
                    ? createProductPage(26, [])
                    : createProductPage(1),
            );

        renderPage("/?page=26");

        await user.click(
            await screen.findByRole("button", {
                name: "Volver a la primera página",
            }),
        );

        expect(
            await screen.findByText("Página 1 de 25"),
        ).toBeInTheDocument();

        expect(
            screen.getByLabelText("URL actual"),
        ).toBeEmptyDOMElement();
    });

    it("displays the error state when the API fails", async () => {
        vi.spyOn(catalogService, "getProducts")
            .mockRejectedValue(
                new Error("Database unavailable"),
            );

        renderPage();

        expect(
            await screen.findByText(
                "No pudimos cargar los productos",
            ),
        ).toBeInTheDocument();
    });

    it("recovers when retrying a failed request", async () => {
        const user = userEvent.setup();

        vi.spyOn(catalogService, "getProducts")
            .mockRejectedValueOnce(
                new Error("Database unavailable"),
            )
            .mockResolvedValueOnce(createProductPage());

        renderPage();

        await user.click(
            await screen.findByRole("button", {
                name: "Reintentar",
            }),
        );

        expect(
            await screen.findByRole("heading", {
                name: "Arroz Diana 500 G",
            }),
        ).toBeInTheDocument();
    });
});



describe("Product listing toolbar integration", () => {
    it("reads sorting and view from the URL", async () => {
        const getProducts = vi.spyOn(
            catalogService,
            "getProducts",
        ).mockResolvedValue(createProductPage(2));

        renderPage("/?page=2&sort=price-desc&view=list");

        await screen.findByRole("heading", {
            name: "Arroz Diana 500 G",
        });

        expect(getProducts).toHaveBeenCalledWith(
            2,
            expect.anything(),
            {},
            "price-desc",
        );

        expect(
            screen.getByRole("combobox", {
                name: "Ordenar por",
            }),
        ).toHaveValue("price-desc");

        expect(
            screen.getByRole("button", {
                name: "Vista listado",
            }),
        ).toHaveAttribute("aria-pressed", "true");
    });

    it("resets pagination and preserves filters when sorting", async () => {
        const user = userEvent.setup();

        const getProducts = vi.spyOn(
            catalogService,
            "getProducts",
        ).mockImplementation(async (page) =>
            createProductPage(page),
        );

        renderPage("/?dept=bebidas&page=3&view=list");

        await screen.findByText("Página 3 de 25");

        await user.selectOptions(
            screen.getByRole("combobox", {
                name: "Ordenar por",
            }),
            "price-asc",
        );

        await screen.findByText("Página 1 de 25");

        expect(getProducts).toHaveBeenLastCalledWith(
            1,
            expect.anything(),
            { dept: "bebidas" },
            "price-asc",
        );

        const params = new URLSearchParams(
            screen.getByLabelText("URL actual").textContent ?? "",
        );

        expect(params.has("page")).toBe(false);
        expect(params.get("dept")).toBe("bebidas");
        expect(params.get("sort")).toBe("price-asc");
        expect(params.get("view")).toBe("list");
    });

    it("changes presentation without requesting products again", async () => {
        const user = userEvent.setup();

        const getProducts = vi.spyOn(
            catalogService,
            "getProducts",
        ).mockResolvedValue(createProductPage(2));

        renderPage("/?page=2&sort=price-asc");

        await screen.findByRole("heading", {
            name: "Arroz Diana 500 G",
        });

        expect(getProducts).toHaveBeenCalledTimes(1);

        await user.click(
            screen.getByRole("button", {
                name: "Vista listado",
            }),
        );

        expect(
            screen.getByRole("button", {
                name: "Vista listado",
            }),
        ).toHaveAttribute("aria-pressed", "true");

        const params = new URLSearchParams(
            screen.getByLabelText("URL actual").textContent ?? "",
        );

        expect(params.get("page")).toBe("2");
        expect(params.get("sort")).toBe("price-asc");
        expect(params.get("view")).toBe("list");

        expect(getProducts).toHaveBeenCalledTimes(1);

        expect(
            screen.getByRole("heading", {
                name: "Arroz Diana 500 G",
            }),
        ).toBeInTheDocument();
    });

    it("displays the products returned for the selected sort", async () => {
        const user = userEvent.setup();

        vi.spyOn(catalogService, "getProducts")
            .mockImplementation(async (
                page, _signal, _filters, sort,
            ) => createProductPage(page, [
                createProduct({
                    name: sort === "price-desc"
                        ? "Producto mayor precio"
                        : "Producto inicial",
                }),
            ]));

        renderPage();

        await screen.findByRole("heading", {
            name: "Producto inicial",
        });

        await user.selectOptions(
            screen.getByRole("combobox"),
            "price-desc",
        );

        expect(
            await screen.findByRole("heading", {
                name: "Producto mayor precio",
            }),
        ).toBeInTheDocument();

        expect(
            screen.queryByRole("heading", {
                name: "Producto inicial",
            }),
        ).not.toBeInTheDocument();
    });

    it("falls back to default preferences for invalid URL values", async () => {
        const getProducts = vi.spyOn(
            catalogService,
            "getProducts",
        ).mockResolvedValue(createProductPage());

        renderPage("/?sort=invalid&view=invalid");

        await screen.findByRole("heading", {
            name: "Arroz Diana 500 G",
        });

        expect(getProducts).toHaveBeenCalledWith(
            1,
            expect.anything(),
            {},
            "default",
        );

        expect(
            screen.getByRole("combobox"),
        ).toHaveValue("default");
    });
});

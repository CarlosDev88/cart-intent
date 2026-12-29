import { CartProvider } from "../../contexts/CartProvider";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
    MemoryRouter,
    Routes,
    Route,
    Link,
    useLocation,
} from "react-router-dom";

import {
    QueryClient,
    QueryClientProvider,
} from "@tanstack/react-query";

import type { ProductDetail } from "@cart-intent/shared";

import { catalogService } from "../../services/catalog.service";
import { ApiError } from "../../services/api-client";

import {
    createProductDetail,
    createVariantProduct,
    productId,
    otherProductId,
} from "../../test/fixtures/product-detail.fixture";

import { PDP } from "./PDP";

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

function LocationProbe() {
    const location = useLocation();

    return (
        <output aria-label="URL actual">
            {location.pathname}
            {location.search}
        </output>
    );
}

function renderPage(
    path = `/producto/${productId}`,
    state?: unknown,
) {
    const client = new QueryClient({
        defaultOptions: {
            queries: {
                retry: false,
                retryDelay: 0,
                gcTime: 0,
            },
        },
    });

    return render(
        <MemoryRouter initialEntries={[{ pathname: path, state }]}>
            <QueryClientProvider client={client}>
                <CartProvider>
                    <Routes>
                        <Route
                            path="/producto/:productId"
                            element={<PDP />}
                        />

                        <Route
                            path="/"
                            element={<h1>Catálogo</h1>}
                        />

                        <Route
                            path="/s"
                            element={<h1>Resultados</h1>}
                        />
                    </Routes>

                    <Link to={`/producto/${otherProductId}`}>
                        Otro producto
                    </Link>

                    <LocationProbe />
                </CartProvider>
            </QueryClientProvider>
        </MemoryRouter>,
    );
}

describe("Product detail page", () => {
    it("renders a loading state", () => {
        vi.spyOn(catalogService, "getProductById")
            .mockImplementation(
                () => new Promise<ProductDetail>(() => {}),
            );

        renderPage();

        expect(screen.getByText("Cargando producto"))
            .toBeInTheDocument();
    });

    it("renders the actual product title, price, image and description", async () => {
        const product = createProductDetail();

        vi.spyOn(catalogService, "getProductById")
            .mockResolvedValue(product);

        renderPage();

        expect(await screen.findByRole("heading", {
            name: product.name,
            level: 1,
        })).toBeInTheDocument();

        expect(screen.getByRole("img", {
            name: product.name,
        })).toHaveAttribute("src", product.thumbnail?.url);

        expect(screen.getByText(/2\.100/))
            .toBeInTheDocument();

        expect(screen.getByText("Descripcion de prueba."))
            .toBeInTheDocument();
    });

    it("handles a missing product", async () => {
        vi.spyOn(catalogService, "getProductById")
            .mockRejectedValue(
                new ApiError("Missing", 404, "PRODUCT_NOT_FOUND"),
            );

        renderPage();

        expect(await screen.findByText("Producto no encontrado"))
            .toBeInTheDocument();
    });

    it("rejects an invalid product ID without calling the service", () => {
        const mock = vi.spyOn(catalogService, "getProductById");

        renderPage("/producto/invalid");

        expect(screen.getByText("Producto no encontrado"))
            .toBeInTheDocument();

        expect(mock).not.toHaveBeenCalled();
    });

    it("recovers after a transient API failure", async () => {
        const user = userEvent.setup();

        vi.spyOn(catalogService, "getProductById")
            .mockRejectedValueOnce(new Error("Offline"))
            .mockRejectedValueOnce(new Error("Offline"))
            .mockResolvedValueOnce(createProductDetail());

        renderPage();

        await user.click(await screen.findByRole("button", {
            name: "Reintentar",
        }));

        expect(await screen.findByRole("heading", {
            name: "Arroz de prueba",
        })).toBeInTheDocument();
    });

    it("updates price, reference, image and stock with the selected SKU", async () => {
        const user = userEvent.setup();
        const product = createVariantProduct();

        vi.spyOn(catalogService, "getProductById")
            .mockResolvedValue(product);

        renderPage();

        await screen.findByRole("heading", {
            name: product.name,
        });

        await user.click(screen.getByRole("button", {
            name: "Color #FF0000",
        }));

        await user.click(screen.getByRole("button", {
            name: "Talla M",
        }));

        expect(screen.getByText(/9\.000/))
            .toBeInTheDocument();

        expect(screen.getByText(/12\.000/))
            .toBeInTheDocument();

        expect(screen.getByText("Referencia: REF-3"))
            .toBeInTheDocument();

        expect(screen.getByRole("img", {
            name: product.name,
        })).toHaveAttribute(
            "src",
            product.skus[2]!.images[0]!.url,
        );

        const plus = screen.getByRole("button", {
            name: "Aumentar cantidad",
        });

        await user.click(plus);
        await user.click(plus);

        expect(screen.getByRole("spinbutton", {
            name: "Cantidad",
        })).toHaveValue(3);

        expect(plus).toBeDisabled();
    });

    it("resets quantity when the selected variant changes", async () => {
        const user = userEvent.setup();

        vi.spyOn(catalogService, "getProductById")
            .mockResolvedValue(createVariantProduct());

        renderPage();

        await user.click(await screen.findByRole("button", {
            name: "Color #FF0000",
        }));

        await user.click(screen.getByRole("button", {
            name: "Talla M",
        }));

        await user.click(screen.getByRole("button", {
            name: "Aumentar cantidad",
        }));

        expect(screen.getByRole("spinbutton", {
            name: "Cantidad",
        })).toHaveValue(2);

        await user.click(screen.getByRole("button", {
            name: "Talla L",
        }));

        expect(screen.getByRole("spinbutton", {
            name: "Cantidad",
        })).toHaveValue(1);

        expect(screen.getByRole("button", {
            name: "Aumentar cantidad",
        })).toBeDisabled();
    });

    it("returns to the exact previous catalog URL", async () => {
        const user = userEvent.setup();

        vi.spyOn(catalogService, "getProductById")
            .mockResolvedValue(createProductDetail());

        const previous =
            "/?dept=bebidas&page=2&sort=price-asc&view=list";

        renderPage(`/producto/${productId}`, {
            catalogReturnTo: previous,
        });

        await user.click(await screen.findByRole("link", {
            name: /Volver a resultados/,
        }));

        expect(screen.getByLabelText("URL actual"))
            .toHaveTextContent(previous);
    });

    it("falls back to the catalog when opened directly", async () => {
        const user = userEvent.setup();

        vi.spyOn(catalogService, "getProductById")
            .mockResolvedValue(createProductDetail());

        renderPage();

        await user.click(await screen.findByRole("link", {
            name: /Volver a resultados/,
        }));

        expect(screen.getByRole("heading", {
            name: "Catálogo",
        })).toBeInTheDocument();
    });

    it("rejects an external return URL", async () => {
        vi.spyOn(catalogService, "getProductById")
            .mockResolvedValue(createProductDetail());

        renderPage(`/producto/${productId}`, {
            catalogReturnTo: "//example.test",
        });

        expect(await screen.findByRole("link", {
            name: /Volver a resultados/,
        })).toHaveAttribute("href", "/");
    });

    it("clears the previous SKU and quantity when navigating to another product", async () => {
        const user = userEvent.setup();

        const first = createVariantProduct();

        const second = createProductDetail({
            id: otherProductId,
            name: "Segundo producto",
        });

        vi.spyOn(catalogService, "getProductById")
            .mockImplementation(async (id) =>
                id === productId ? first : second,
            );

        renderPage();

        await user.click(await screen.findByRole("button", {
            name: "Color #FF0000",
        }));

        await user.click(screen.getByRole("button", {
            name: "Talla M",
        }));

        await user.click(screen.getByRole("button", {
            name: "Aumentar cantidad",
        }));

        await user.click(screen.getByRole("link", {
            name: "Otro producto",
        }));

        expect(await screen.findByRole("heading", {
            name: second.name,
        })).toBeInTheDocument();

        expect(screen.queryByRole("button", {
            name: "Talla M",
        })).not.toBeInTheDocument();

        expect(screen.getByRole("spinbutton", {
            name: "Cantidad",
        })).toHaveValue(1);
    });
});

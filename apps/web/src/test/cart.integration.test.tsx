import {
    QueryClient,
    QueryClientProvider,
} from "@tanstack/react-query";

import {
    MemoryRouter,
    useLocation,
    useNavigate,
} from "react-router-dom";

import {
    cleanup,
    render,
    screen,
    waitFor,
    within,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import type { OrderForm } from "@cart-intent/shared";

import App from "../App";

import { catalogService } from "../services/catalog.service";
import { cartService } from "../services/cart.service";
import { ApiError } from "../services/api-client";

import {
    createProduct,
    createProductPage,
} from "./fixtures/catalog.fixture";

import {
    createProductDetail,
    createSku,
    createVariantProduct,
} from "./fixtures/product-detail.fixture";

import {
    createCartItem,
    createOrderForm,
    orderFormId,
    otherOrderFormId,
    productId,
    skuId,
} from "./fixtures/cart.fixture";

// La navegación de departamentos no pertenece
// al dominio que estamos verificando.

vi.mock("../hooks/useDepartments", () => ({
    useDepartments: () => ({
        departments: [],
    }),
}));

// Simulamos el comportamiento mínimo del diálogo
// necesario en jsdom. Playwright verifica su
// comportamiento modal y foco en un navegador real.

const dialogPrototype = HTMLDialogElement.prototype;

const originalShowModal = Object.getOwnPropertyDescriptor(
    dialogPrototype,
    "showModal",
);

const originalClose = Object.getOwnPropertyDescriptor(
    dialogPrototype,
    "close",
);

beforeEach(() => {
    Object.defineProperty(dialogPrototype, "showModal", {
        configurable: true,
        writable: true,
        value: function (this: HTMLDialogElement) {
            this.setAttribute("open", "");
        },
    });

    Object.defineProperty(dialogPrototype, "close", {
        configurable: true,
        writable: true,
        value: function (this: HTMLDialogElement) {
            this.removeAttribute("open");
        },
    });
});

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();

    if (originalShowModal) {
        Object.defineProperty(
            dialogPrototype,
            "showModal",
            originalShowModal,
        );
    } else {
        Reflect.deleteProperty(dialogPrototype, "showModal");
    }

    if (originalClose) {
        Object.defineProperty(
            dialogPrototype,
            "close",
            originalClose,
        );
    } else {
        Reflect.deleteProperty(dialogPrototype, "close");
    }
});

// Producto con un único SKU para comprobar la
// sincronización entre todas las superficies de compra.

const summary = createProduct({
    id: productId,
    name: "Arroz Diana",
    skuCount: 1,
    defaultSkuId: skuId,
    available: true,
    price: 5000,
    listPrice: 6000,
});

const detail = createProductDetail({
    ...summary,
    skus: [
        createSku(1, {
            id: skuId,
            name: "Presentación 1000 g",
            price: 5000,
            listPrice: 6000,
            stock: 10,
        }),
    ],
});

// Backend simulado con estado independiente por prueba.
//
// A diferencia de un mock estático, conserva las cantidades
// entre solicitudes y permite recuperar el mismo OrderForm
// desde una nueva instancia de la aplicación.

function mockBackend(
    initialCart = createOrderForm(),
) {
    let serverCart: OrderForm = initialCart;

    vi.spyOn(catalogService, "getProducts")
        .mockImplementation(async (page) =>
            createProductPage(page, [summary]),
        );

    vi.spyOn(catalogService, "getProductById")
        .mockResolvedValue(detail);

    const create = vi.spyOn(cartService, "create")
        .mockImplementation(async () => {
            serverCart = createOrderForm();

            return serverCart;
        });

    const getById = vi.spyOn(cartService, "getById")
        .mockImplementation(async (id) => {
            if (id !== serverCart.orderFormId) {
                throw new ApiError(
                    "El carrito no existe.",
                    404,
                    "ORDER_FORM_NOT_FOUND",
                );
            }

            return serverCart;
        });

    const patch = vi.spyOn(cartService, "setItemQuantity")
        .mockImplementation(async (id, itemId, quantity) => {
            if (id !== serverCart.orderFormId) {
                throw new ApiError(
                    "El carrito no existe.",
                    404,
                    "ORDER_FORM_NOT_FOUND",
                );
            }

            const remaining = serverCart.items.filter(
                (item) => item.skuId !== itemId,
            );

            if (quantity > 0) {
                remaining.push(
                    createCartItem({
                        skuId: itemId,
                        quantity,
                    }),
                );
            }

            serverCart = createOrderForm({
                orderFormId: id,
                items: remaining,
            });

            return serverCart;
        });

    return {
        create,
        getById,
        patch,
        currentCart: () => serverCart,
    };
}

function NavigationProbe() {
    const location = useLocation();
    const navigate = useNavigate();

    return (
        <>
            <output aria-label="URL del carrito">
                {location.pathname}
                {location.search}
                {location.hash}
            </output>

            <button
                type="button"
                onClick={() => {
                    void navigate(-1);
                }}
            >
                Historial anterior
            </button>

            <button
                type="button"
                onClick={() => {
                    void navigate(1);
                }}
            >
                Historial siguiente
            </button>
        </>
    );
}

function renderSession(
    entries = ["/"],
    initialIndex = entries.length - 1,
) {
    const client = new QueryClient({
        defaultOptions: {
            queries: {
                retry: false,
                retryDelay: 0,
                gcTime: 0,
            },
            mutations: {
                retry: false,
            },
        },
    });

    const result = render(
        <MemoryRouter
            initialEntries={entries}
            initialIndex={initialIndex}
        >
            <QueryClientProvider client={client}>
                <App />
                <NavigationProbe />
            </QueryClientProvider>
        </MemoryRouter>,
    );

    return {
        ...result,
        user: userEvent.setup(),
    };
}

function currentUrl(): URL {
    return new URL(
        screen.getByLabelText("URL del carrito")
            .textContent ?? "/",
        "https://example.test",
    );
}

function cartButton(quantity: number) {
    return screen.getByRole("button", {
        name: `Carrito, ${quantity} unidades`,
    });
}

function miniCart() {
    return screen.getByRole("dialog", {
        name: "Tu carrito",
    });
}

function productCard() {
    return screen.getByRole("article");
}

function productInformation() {
    return screen.getByRole("region", {
        name: "Información del producto",
    });
}

async function expectCounter(quantity: number) {
    await waitFor(() => {
        expect(cartButton(quantity)).toBeInTheDocument();
    });
}

async function clickEnabled(
    user: ReturnType<typeof userEvent.setup>,
    getButton: () => HTMLElement,
) {
    await waitFor(() => {
        expect(getButton()).toBeEnabled();
    });

    await user.click(getButton());
}

describe("Cart integration", () => {
    it("synchronizes PLP, MiniCart, PDP and Header through one order form", async () => {
        const backend = mockBackend();
        const { user } = renderSession([
            "/?sort=price-asc&view=list&page=2",
        ]);

        await screen.findByRole("heading", {
            name: summary.name,
        });

        await clickEnabled(user, () =>
            within(productCard()).getByRole("button", {
                name: "Agregar al carrito",
            }),
        );

        await screen.findByRole("dialog", {
            name: "Tu carrito",
        });

        await expectCounter(1);

        expect(
            currentUrl().searchParams.get("orderFormId"),
        ).toBe(orderFormId);

        expect(
            currentUrl().searchParams.get("sort"),
        ).toBe("price-asc");

        expect(
            currentUrl().searchParams.get("view"),
        ).toBe("list");

        expect(
            currentUrl().searchParams.get("page"),
        ).toBe("2");

        expect(backend.create).toHaveBeenCalledTimes(1);

        expect(
            within(miniCart()).getByRole("spinbutton"),
        ).toHaveValue(1);

        await clickEnabled(user, () =>
            within(miniCart()).getByRole("button", {
                name: /Aumentar cantidad/,
            }),
        );

        await expectCounter(2);

        await waitFor(() => {
            expect(
                within(miniCart()).getByRole("spinbutton"),
            ).toHaveValue(2);
        });

        await user.click(
            within(miniCart()).getByRole("button", {
                name: "Cerrar carrito",
            }),
        );

        expect(
            within(productCard()).getByRole("spinbutton"),
        ).toHaveValue(2);

        expect(
            within(productCard()).queryByRole("button", {
                name: "Agregar al carrito",
            }),
        ).not.toBeInTheDocument();

        await clickEnabled(user, () =>
            within(productCard()).getByRole("button", {
                name: /Aumentar cantidad/,
            }),
        );

        await expectCounter(3);

        await user.click(
            within(productCard()).getByRole("link"),
        );

        await screen.findByRole("heading", {
            name: detail.name,
            level: 1,
        });

        expect(
            currentUrl().searchParams.get("orderFormId"),
        ).toBe(orderFormId);

        expect(
            within(productInformation()).getByRole("spinbutton"),
        ).toHaveValue(3);

        expect(
            within(productInformation()).queryByRole("button", {
                name: "Agregar al carrito",
            }),
        ).not.toBeInTheDocument();

        await clickEnabled(user, () =>
            within(productInformation()).getByRole("button", {
                name: "Aumentar cantidad",
            }),
        );

        await expectCounter(4);

        await user.click(cartButton(4));

        await screen.findByRole("dialog", {
            name: "Tu carrito",
        });

        expect(
            within(miniCart()).getByRole("spinbutton"),
        ).toHaveValue(4);

        await clickEnabled(user, () =>
            within(miniCart()).getByRole("button", {
                name: /^Eliminar Arroz Diana/,
            }),
        );

        await expectCounter(0);

        await within(miniCart()).findByText(
            "Tu carrito está vacío",
        );

        expect(backend.currentCart().items).toEqual([]);
        expect(backend.currentCart().value).toBe(0);

        await user.click(
            within(miniCart()).getByRole("button", {
                name: "Seguir comprando",
            }),
        );

        expect(
            within(productInformation()).getByRole("button", {
                name: "Agregar al carrito",
            }),
        ).toBeEnabled();

        expect(
            within(productInformation()).getByRole("spinbutton"),
        ).toHaveValue(1);

        await user.click(screen.getByRole("link", {
            name: /Volver a resultados/,
        }));

        await screen.findByRole("heading", {
            name: summary.name,
        });

        expect(
            within(productCard()).getByRole("button", {
                name: "Agregar al carrito",
            }),
        ).toBeEnabled();

        expect(
            currentUrl().searchParams.get("orderFormId"),
        ).toBe(orderFormId);

        expect(backend.create).toHaveBeenCalledTimes(1);
    });

    it("adds the selected PDP quantity and synchronizes the PLP", async () => {
        const backend = mockBackend();

        const { user } = renderSession([
            `/producto/${productId}`,
        ]);

        await screen.findByRole("heading", {
            name: detail.name,
            level: 1,
        });

        await clickEnabled(user, () =>
            within(productInformation()).getByRole("button", {
                name: "Aumentar cantidad",
            }),
        );

        expect(
            within(productInformation()).getByRole("spinbutton"),
        ).toHaveValue(2);

        await clickEnabled(user, () =>
            within(productInformation()).getByRole("button", {
                name: "Agregar al carrito",
            }),
        );

        await expectCounter(2);

        await screen.findByRole("dialog", {
            name: "Tu carrito",
        });

        expect(
            backend.patch.mock.calls[0].slice(0, 3),
        ).toEqual([orderFormId, skuId, 2]);

        expect(backend.currentCart().value).toBe(10000);

        await user.click(
            within(miniCart()).getByRole("button", {
                name: "Cerrar carrito",
            }),
        );

        await user.click(screen.getByRole("link", {
            name: /Volver a resultados/,
        }));

        await screen.findByRole("heading", {
            name: summary.name,
        });

        expect(
            within(productCard()).getByRole("spinbutton"),
        ).toHaveValue(2);
    });

    it("recovers an existing order form from a shared URL", async () => {
        const backend = mockBackend(
            createOrderForm({
                items: [
                    createCartItem({ quantity: 3 }),
                ],
            }),
        );

        const { user } = renderSession([
            `/?orderFormId=${orderFormId}`,
        ]);

        await expectCounter(3);

        expect(backend.create).not.toHaveBeenCalled();

        expect(backend.getById).toHaveBeenCalledWith(
            orderFormId,
            expect.any(AbortSignal),
        );

        await user.click(cartButton(3));

        await screen.findByRole("dialog", {
            name: "Tu carrito",
        });

        expect(
            within(miniCart()).getByRole("spinbutton"),
        ).toHaveValue(3);

        expect(backend.currentCart().value).toBe(15000);
    });

    it("retains and reuses an empty cart after remounting the application", async () => {
        const backend = mockBackend(
            createOrderForm({
                items: [
                    createCartItem({ quantity: 1 }),
                ],
            }),
        );

        const session = renderSession([
            `/?orderFormId=${orderFormId}`,
        ]);

        await expectCounter(1);

        await screen.findByRole("heading", {
            name: summary.name,
        });

        await clickEnabled(session.user, () =>
            within(productCard()).getByRole("button", {
                name: /Disminuir cantidad/,
            }),
        );

        await expectCounter(0);

        await waitFor(() => {
            expect(backend.currentCart().items).toEqual([]);
        });

        const sharedUrl =
            currentUrl().pathname + currentUrl().search;

        expect(
            currentUrl().searchParams.get("orderFormId"),
        ).toBe(orderFormId);

        session.unmount();

        const nextSession = renderSession([sharedUrl]);

        await screen.findByRole("heading", {
            name: summary.name,
        });

        await clickEnabled(nextSession.user, () =>
            within(productCard()).getByRole("button", {
                name: "Agregar al carrito",
            }),
        );

        await expectCounter(1);

        expect(backend.create).not.toHaveBeenCalled();

        expect(
            backend.currentCart().orderFormId,
        ).toBe(orderFormId);
    });

    it("preserves the cart when returning to history entries created before it existed", async () => {
        mockBackend();

        const { user } = renderSession([
            "/?sort=name-asc",
            "/?page=2",
        ]);

        await screen.findByRole("heading", {
            name: summary.name,
        });

        await clickEnabled(user, () =>
            within(productCard()).getByRole("button", {
                name: "Agregar al carrito",
            }),
        );

        await expectCounter(1);

        await screen.findByRole("dialog", {
            name: "Tu carrito",
        });

        await user.click(
            within(miniCart()).getByRole("button", {
                name: "Cerrar carrito",
            }),
        );

        await user.click(screen.getByRole("button", {
            name: "Historial anterior",
        }));

        await waitFor(() => {
            expect(
                currentUrl().searchParams.get("sort"),
            ).toBe("name-asc");

            expect(
                currentUrl().searchParams.get("orderFormId"),
            ).toBe(orderFormId);
        });

        await expectCounter(1);

        await user.click(screen.getByRole("button", {
            name: "Historial siguiente",
        }));

        await waitFor(() => {
            expect(
                currentUrl().searchParams.get("page"),
            ).toBe("2");

            expect(
                currentUrl().searchParams.get("orderFormId"),
            ).toBe(orderFormId);
        });
    });

    it("removes invalid identifiers without requesting the cart API", async () => {
        const backend = mockBackend();

        renderSession([
            "/?orderFormId=invalid&page=2&sort=price-asc",
        ]);

        await waitFor(() => {
            expect(
                currentUrl().searchParams.has("orderFormId"),
            ).toBe(false);
        });

        expect(
            currentUrl().searchParams.get("page"),
        ).toBe("2");

        expect(
            currentUrl().searchParams.get("sort"),
        ).toBe("price-asc");

        expect(await screen.findByRole("alert")).toHaveTextContent("El identificador del carrito no es válido.");

        expect(backend.getById).not.toHaveBeenCalled();
        expect(backend.create).not.toHaveBeenCalled();
    });

    it("recovers safely when the requested order form no longer exists", async () => {
        const backend = mockBackend();

        renderSession([
            `/?orderFormId=${otherOrderFormId}&page=2`,
        ]);

        await waitFor(() => {
            expect(
                currentUrl().searchParams.has("orderFormId"),
            ).toBe(false);
        });

        expect(
            currentUrl().searchParams.get("page"),
        ).toBe("2");

        expect(await screen.findByRole("alert")).toHaveTextContent("El carrito solicitado ya no existe.");

        expect(backend.create).not.toHaveBeenCalled();
    });

    it("rolls back quantities and totals after an inventory rejection", async () => {
        const backend = mockBackend(
            createOrderForm({
                items: [
                    createCartItem({ quantity: 2 }),
                ],
            }),
        );

        backend.patch.mockRejectedValueOnce(
            new ApiError(
                "Inventario insuficiente.",
                409,
                "INSUFFICIENT_STOCK",
            ),
        );

        const { user } = renderSession([
            `/?orderFormId=${orderFormId}`,
        ]);

        await expectCounter(2);

        await screen.findByRole("heading", {
            name: summary.name,
        });

        await clickEnabled(user, () =>
            within(productCard()).getByRole("button", {
                name: /Aumentar cantidad/,
            }),
        );

        expect(
            await screen.findByRole("alert"),
        ).toHaveTextContent("Inventario insuficiente.");

        await expectCounter(2);

        expect(
            within(productCard()).getByRole("spinbutton"),
        ).toHaveValue(2);

        expect(backend.currentCart().value).toBe(10000);

        await user.click(screen.getByRole("button", {
            name: "Cerrar aviso",
        }));

        expect(
            screen.queryByRole("alert"),
        ).not.toBeInTheDocument();
    });

    it("requires SKU selection for products with multiple variants", async () => {
        const backend = mockBackend();
        const variant = createVariantProduct();

        const variantSummary = createProduct({
            id: variant.id,
            name: variant.name,
            available: true,
            skuCount: variant.skus.length,
            defaultSkuId: null,
        });

        vi.mocked(catalogService.getProducts)
            .mockImplementation(async (page) =>
                createProductPage(page, [variantSummary]),
            );

        vi.mocked(catalogService.getProductById)
            .mockResolvedValue(variant);

        const { user } = renderSession();

        await screen.findByRole("heading", {
            name: variant.name,
        });

        await clickEnabled(user, () =>
            within(productCard()).getByRole("button", {
                name: "Elegir opciones",
            }),
        );

        await screen.findByRole("heading", {
            name: variant.name,
            level: 1,
        });

        expect(currentUrl().pathname).toBe(
            `/producto/${variant.id}`,
        );

        expect(
            within(productInformation()).getByRole("button", {
                name: "Agregar al carrito",
            }),
        ).toBeDisabled();

        expect(backend.create).not.toHaveBeenCalled();
        expect(backend.patch).not.toHaveBeenCalled();
    });
});

import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
    within,
} from "@testing-library/react";

import {
    MemoryRouter,
    Route,
    Routes,
    useLocation,
} from "react-router-dom";

import {
    QueryClient,
    QueryClientProvider,
} from "@tanstack/react-query";

import type {
    OrderFormItem,
} from "@cart-intent/shared";

import { CartProvider } from "../contexts/CartProvider";
import { useCart } from "../hooks/useCart";

import { PDP } from "../pages/PDP";

import { MiniCart } from "../components/organisms/MiniCart";
import { CartButton } from "../components/molecules/CartButton";

import { catalogService } from "../services/catalog.service";
import { cartService } from "../services/cart.service";
import { recommendationService } from "../services/recommendation.service";
import { ApiError } from "../services/api-client";

import {
    createCartItem,
    createOrderForm,
} from "./fixtures/cart.fixture";

import { createProductDetail } from "./fixtures/product-detail.fixture";

import {
    createRecommendation,
    createRecommendationResponse,
    recommendationCartId,
    recommendationProductId,
    recommendedProductId,
    recommendedSkuId,
} from "./fixtures/recommendation.fixture";

// jsdom no implementa completamente los dialogos nativos.
// Simulamos exclusivamente su apertura y cierre.

Object.defineProperty(
    HTMLDialogElement.prototype,
    "showModal",
    {
        configurable: true,
        writable: true,

        value: function (this: HTMLDialogElement) {
            this.setAttribute("open", "");
        },
    },
);

Object.defineProperty(
    HTMLDialogElement.prototype,
    "close",
    {
        configurable: true,
        writable: true,

        value: function (this: HTMLDialogElement) {
            this.removeAttribute("open");
        },
    },
);
const clients: QueryClient[] = [];

const sourceSkuId =
    "11111111-1111-4111-8111-111111111111";

const secondProductId =
    "ffffffff-ffff-4fff-8fff-ffffffffffff";

const secondSkuId =
    "99999999-9999-4999-8999-999999999999";

afterEach(() => {
    cleanup();

    clients.forEach((client) => client.clear());
    clients.length = 0;

    vi.restoreAllMocks();
});

// Utilizamos el botón comercial y el contexto reales.
// Evitamos introducir dependencias ajenas como el buscador.

function CartControls() {
    const {
        orderForm,
        isOpen,
        openCart,
    } = useCart();

    return (
        <CartButton
            totalQuantity={orderForm?.totalQuantity ?? 0}
            isOpen={isOpen}
            onClick={openCart}
        />
    );
}

function LocationProbe() {
    const location = useLocation();

    return (
        <output data-testid="location">
            {location.pathname}
            {location.search}
        </output>
    );
}

function buildOrderForm(items: OrderFormItem[]) {
    return createOrderForm({
        orderFormId: recommendationCartId,

        items,

        value: items.reduce(
            (total, item) => total + item.lineTotal,
            0,
        ),

        totalQuantity: items.reduce(
            (total, item) => total + item.quantity,
            0,
        ),
    });
}

// Simula un backend persistente.
// Cada modificación confirmada afecta las consultas
// posteriores del carrito y sus recomendaciones.

function setup(options: {
    rejectMutation?: boolean;
    rejectRecommendations?: boolean;
} = {}) {
    const sourceItem = createCartItem({
        productId: recommendationProductId,
        skuId: sourceSkuId,

        name: "Avena de prueba",

        quantity: 1,
        price: 2250,
        lineTotal: 2250,
    });

    const milkItem = createCartItem({
        productId: recommendedProductId,
        skuId: recommendedSkuId,

        name: "Leche entera 900 ml",

        quantity: 1,
        price: 3150,
        lineTotal: 3150,
    });

    const secondItem = createCartItem({
        productId: secondProductId,
        skuId: secondSkuId,

        name: "Banano de prueba",

        quantity: 1,
        price: 2000,
        lineTotal: 2000,
    });

    let current = buildOrderForm([sourceItem]);

    const milk = createRecommendation();

    const banana = createRecommendation({
        product: {
            ...milk.product,

            id: secondProductId,
            defaultSkuId: secondSkuId,

            name: "Banano de prueba",
            slug: "banano-de-prueba",

            price: 2000,
            listPrice: null,
        },
    });

    vi.spyOn(
        catalogService,
        "getProductById",
    ).mockResolvedValue(
        createProductDetail({
            id: recommendationProductId,
            name: "Avena de prueba",
        }),
    );

    vi.spyOn(
        cartService,
        "getById",
    ).mockImplementation(
        async () => current,
    );

    const patch = vi.spyOn(
        cartService,
        "setItemQuantity",
    ).mockImplementation(
        async (id, skuId, quantity) => {
            expect(id).toBe(recommendationCartId);

            if (options.rejectMutation) {
                throw new ApiError(
                    "Inventario insuficiente",
                    409,
                    "INSUFFICIENT_STOCK",
                );
            }

            const available = [
                sourceItem,
                milkItem,
                secondItem,
            ];

            const template = available.find(
                (item) => item.skuId === skuId,
            );

            if (!template) {
                throw new Error("Unknown test SKU");
            }

            const items = current.items.filter(
                (item) => item.skuId !== skuId,
            );

            if (quantity > 0) {
                items.push({
                    ...template,

                    quantity,
                    lineTotal: quantity * template.price,
                });
            }

            current = buildOrderForm(items);

            return current;
        },
    );

    const recommendations = vi.spyOn(
        recommendationService,
        "getRecommendations",
    ).mockImplementation(
        async (context) => {
            if (options.rejectRecommendations) {
                throw new ApiError(
                    "Recommendations unavailable",
                    404,
                    "HTTP_ERROR",
                );
            }

            const excludedProducts = new Set(
                context.orderFormId
                    ? current.items.map(
                        (item) => item.productId,
                    )
                    : [],
            );

            const products = [milk, banana].filter(
                (recommendation) =>
                    !excludedProducts.has(
                        recommendation.product.id,
                    ),
            );

            return createRecommendationResponse({
                recommendations: products,
            });
        },
    );

    const client = new QueryClient({
        defaultOptions: {
            queries: {
                retry: false,
                retryDelay: 0,
                gcTime: Infinity,
            },

            mutations: {
                retry: false,
            },
        },
    });

    clients.push(client);

    render(
        <MemoryRouter
            initialEntries={[
                `/producto/${recommendationProductId}?orderFormId=${recommendationCartId}`,
            ]}
        >
            <QueryClientProvider client={client}>
                <CartProvider>
                    <CartControls />

                    <main>
                        <Routes>
                            <Route
                                path="/producto/:productId"
                                element={<PDP />}
                            />
                        </Routes>
                    </main>

                    <MiniCart />

                    <LocationProbe />
                </CartProvider>
            </QueryClientProvider>
        </MemoryRouter>,
    );

    return {
        patch,
        recommendations,

        getOrderForm: () => current,
    };
}

function pdp() {
    return within(
        screen.getByRole("main"),
    );
}

async function openMiniCart() {
    const trigger = await screen.findByRole(
        "button",
        { name: "Carrito, 1 unidades" },
    );

    fireEvent.click(trigger);

    return within(
        await screen.findByRole("dialog", {
            name: "Tu carrito",
        }),
    );
}

describe("Recommendations integration", () => {
    it("uses the product and persisted cart as PDP context", async () => {
        const { recommendations } = setup();

        expect(
            await pdp().findByRole("heading", {
                name: "Leche entera 900 ml",
            }),
        ).toBeInTheDocument();

        expect(recommendations).toHaveBeenCalledWith(
            expect.objectContaining({
                productId: recommendationProductId,
                orderFormId: recommendationCartId,
            }),
            expect.any(AbortSignal),
        );
    });

    it("uses the persisted order form as minicart context", async () => {
        const { recommendations } = setup();

        await pdp().findByRole("heading", {
            name: "Leche entera 900 ml",
        });

        const mini = await openMiniCart();

        expect(
            await mini.findByRole("heading", {
                name: "Leche entera 900 ml",
            }),
        ).toBeInTheDocument();

        expect(recommendations).toHaveBeenCalledWith(
            expect.objectContaining({
                orderFormId: recommendationCartId,
                productId: undefined,
            }),
            expect.any(AbortSignal),
        );
    });

    it("adds a PDP recommendation to the existing cart", async () => {
        const {
            patch,
            getOrderForm,
        } = setup();

        const add = await pdp().findByRole("button", {
            name: "Agregar Leche entera 900 ml al carrito",
        });

        await waitFor(() => {
            expect(add).toBeEnabled();
        });

        fireEvent.click(add);

        const mini = within(
            await screen.findByRole("dialog", {
                name: "Tu carrito",
            }),
        );

        const items = await mini.findByRole("list", {
            name: "Productos del carrito",
        });

        expect(
            await within(items).findByText("Leche entera 900 ml"),
        ).toBeInTheDocument();

        expect(patch).toHaveBeenCalledWith(
            recommendationCartId,
            recommendedSkuId,
            1,
        );

        await waitFor(() => {
            expect(getOrderForm().totalQuantity).toBe(2);
            expect(getOrderForm().value).toBe(5400);
        });

        expect(
            mini.getByText(/5\.400/),
        ).toBeInTheDocument();

        expect(
            screen.getByTestId("location"),
        ).toHaveTextContent(
            `orderFormId=${recommendationCartId}`,
        );
    });

    it("updates both shelves after adding a recommendation from the minicart", async () => {
        const {
            patch,
            recommendations,
            getOrderForm,
        } = setup();

        await pdp().findByRole("heading", {
            name: "Leche entera 900 ml",
        });

        const mini = await openMiniCart();

        const add = await mini.findByRole("button", {
            name: "Agregar Leche entera 900 ml al carrito",
        });

        const previousRequestCount =
            recommendations.mock.calls.length;

        fireEvent.click(add);

        await waitFor(() => {
            expect(getOrderForm().totalQuantity).toBe(2);
        });

        await waitFor(() => {
            expect(
                recommendations.mock.calls.length,
            ).toBeGreaterThan(previousRequestCount);
        });

        const miniShelf = await mini.findByRole("list", {
            name: "Productos complementarios",
        });

        expect(
            within(miniShelf).getByText("Banano de prueba"),
        ).toBeInTheDocument();

        expect(
            within(miniShelf).queryByText("Leche entera 900 ml"),
        ).not.toBeInTheDocument();

        fireEvent.click(
            mini.getByRole("button", {
                name: "Cerrar carrito",
            }),
        );

        const detailShelf = await pdp().findByRole("list", {
            name: "Productos complementarios",
        });

        expect(
            within(detailShelf).getByText("Banano de prueba"),
        ).toBeInTheDocument();

        expect(
            within(detailShelf).queryByText("Leche entera 900 ml"),
        ).not.toBeInTheDocument();

        expect(
            screen.getByRole("button", {
                name: "Carrito, 2 unidades",
            }),
        ).toBeInTheDocument();

        expect(patch).toHaveBeenCalledTimes(1);
    });

    it("restores the cart and recommendations after an inventory rejection", async () => {
        const { getOrderForm } = setup({
            rejectMutation: true,
        });

        await pdp().findByRole("heading", {
            name: "Leche entera 900 ml",
        });

        const mini = await openMiniCart();

        fireEvent.click(
            await mini.findByRole("button", {
                name: "Agregar Leche entera 900 ml al carrito",
            }),
        );

        expect(
            await mini.findByRole("alert"),
        ).toHaveTextContent("Inventario insuficiente");

        const add = await mini.findByRole("button", {
            name: "Agregar Leche entera 900 ml al carrito",
        });

        await waitFor(() => {
            expect(add).toBeEnabled();
        });

        const items = mini.getByRole("list", {
            name: "Productos del carrito",
        });

        expect(
            within(items).queryByText("Leche entera 900 ml"),
        ).not.toBeInTheDocument();

        expect(getOrderForm().totalQuantity).toBe(1);
        expect(getOrderForm().value).toBe(2250);

        expect(
            mini.getAllByText(/2\.250/)[0],
        ).toBeInTheDocument();
    });

    it("keeps the product and cart available when recommendations fail", async () => {
        setup({
            rejectRecommendations: true,
        });

        expect(
            await pdp().findByRole("heading", {
                name: "Avena de prueba",
            }),
        ).toBeInTheDocument();

        expect(
            await pdp().findByText(
                "No pudimos cargar las recomendaciones",
            ),
        ).toBeInTheDocument();

        const mini = await openMiniCart();

        const items = await mini.findByRole("list", {
            name: "Productos del carrito",
        });

        expect(
            within(items).getByText("Avena de prueba"),
        ).toBeInTheDocument();

        expect(
            mini.getByRole("button", {
                name: "Seguir comprando",
            }),
        ).toBeEnabled();
    });
});

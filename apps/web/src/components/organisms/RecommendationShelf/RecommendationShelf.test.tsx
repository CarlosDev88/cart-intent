import type { ReactNode } from "react";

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
    QueryClient,
    QueryClientProvider,
} from "@tanstack/react-query";

import { MemoryRouter } from "react-router-dom";

import type {
    RecommendationResponse,
} from "@cart-intent/shared";

import { CartContext } from "../../../contexts/cart.context";

import { recommendationService } from "../../../services/recommendation.service";
import { recommendationKeys } from "../../../queries/recommendation.keys";
import { ApiError } from "../../../services/api-client";

import { createCartContext } from "../../../test/fixtures/cart-context.fixture";

import {
    createCartItem,
    createOrderForm,
} from "../../../test/fixtures/cart.fixture";

import {
    createRecommendation,
    createRecommendationResponse,
    createEmptyRecommendations,
    recommendationCartId,
    recommendationProductId,
} from "../../../test/fixtures/recommendation.fixture";

import { RecommendationShelf } from "./RecommendationShelf";

const clients: QueryClient[] = [];

afterEach(() => {
    cleanup();

    clients.forEach((client) => client.clear());
    clients.length = 0;

    vi.restoreAllMocks();
});

type CartOverrides = Partial<
    ReturnType<typeof createCartContext>
>;

interface SetupOptions {
    placement?: "pdp" | "minicart";
    productId?: string;
    cart?: CartOverrides;
}

// Probamos el organismo utilizando React Query real.
// Solamente sustituimos las respuestas del servicio HTTP.

function setup({
    placement = "pdp",
    productId,
    cart: overrides = {},
}: SetupOptions = {}) {
    const client = new QueryClient({
        defaultOptions: {
            queries: {
                retry: false,
                retryDelay: 0,
                gcTime: Infinity,
            },
        },
    });

    clients.push(client);

    const cart = createCartContext(overrides);

    const initialUrl = cart.orderFormId
        ? `/?orderFormId=${cart.orderFormId}`
        : "/";

    function Wrapper({
        children,
    }: {
        children: ReactNode;
    }) {
        return (
            <MemoryRouter initialEntries={[initialUrl]}>
                <QueryClientProvider client={client}>
                    <CartContext.Provider value={cart}>
                        {children}
                    </CartContext.Provider>
                </QueryClientProvider>
            </MemoryRouter>
        );
    }

    const view = render(
        <RecommendationShelf
            placement={placement}
            productId={productId}
        />,
        { wrapper: Wrapper },
    );

    return {
        ...view,
        client,
        cart,
    };
}

function populatedCart(): CartOverrides {
    return {
        orderFormId: recommendationCartId,

        isOpen: true,

        orderForm: createOrderForm({
            orderFormId: recommendationCartId,

            items: [
                createCartItem({
                    productId: recommendationProductId,
                }),
            ],
        }),
    };
}

function mockRecommendations(
    response = createRecommendationResponse(),
) {
    return vi.spyOn(
        recommendationService,
        "getRecommendations",
    ).mockResolvedValue(response);
}

describe("RecommendationShelf", () => {
    it("renders complementary products in the PDP", async () => {
        mockRecommendations();

        setup({
            productId: recommendationProductId,
        });

        const list = await screen.findByRole("list", {
            name: "Productos complementarios",
        });

        expect(
            screen.getByRole("heading", {
                name: "Completa tu compra",
            }),
        ).toBeInTheDocument();

        expect(
            within(list).getByRole("heading", {
                name: "Leche entera 900 ml",
            }),
        ).toBeInTheDocument();
    });

    it("requests recommendations using the current product", async () => {
        const service = mockRecommendations();

        setup({
            productId: recommendationProductId,
        });

        await waitFor(() => {
            expect(service).toHaveBeenCalledWith(
                expect.objectContaining({
                    productId: recommendationProductId,
                }),
                expect.any(AbortSignal),
            );
        });
    });

    it("combines product and cart context in the PDP", async () => {
        const service = mockRecommendations();

        setup({
            productId: recommendationProductId,
            cart: populatedCart(),
        });

        await waitFor(() => {
            expect(service).toHaveBeenCalledWith(
                expect.objectContaining({
                    productId: recommendationProductId,
                    orderFormId: recommendationCartId,
                }),
                expect.any(AbortSignal),
            );
        });
    });

    it("loads cart recommendations inside an open minicart", async () => {
        const service = mockRecommendations();

        setup({
            placement: "minicart",
            cart: populatedCart(),
        });

        expect(
            await screen.findByRole("heading", {
                name: "Leche entera 900 ml",
            }),
        ).toBeInTheDocument();

        expect(service).toHaveBeenCalledWith(
            expect.objectContaining({
                orderFormId: recommendationCartId,
            }),
            expect.any(AbortSignal),
        );
    });

    it("does not request recommendations for a closed minicart", () => {
        const service = mockRecommendations();

        setup({
            placement: "minicart",
            cart: {
                ...populatedCart(),
                isOpen: false,
            },
        });

        expect(service).not.toHaveBeenCalled();

        expect(
            screen.queryByText("Completa tu compra"),
        ).not.toBeInTheDocument();
    });

    it("does not request recommendations for an empty cart", () => {
        const service = mockRecommendations();

        setup({
            placement: "minicart",

            cart: {
                orderFormId: recommendationCartId,
                isOpen: true,

                orderForm: createOrderForm({
                    orderFormId: recommendationCartId,
                    items: [],
                }),
            },
        });

        expect(service).not.toHaveBeenCalled();

        expect(
            screen.queryByText("Completa tu compra"),
        ).not.toBeInTheDocument();
    });

    it("does not request recommendations without a product or cart", () => {
        const service = mockRecommendations();

        setup();

        expect(service).not.toHaveBeenCalled();
    });

    it("exposes a loading state during the initial request", async () => {
        vi.spyOn(
            recommendationService,
            "getRecommendations",
        ).mockImplementation(
            () => new Promise<RecommendationResponse>(() => undefined),
        );

        setup({
            productId: recommendationProductId,
        });

        expect(
            await screen.findByText("Cargando recomendaciones"),
        ).toBeInTheDocument();
    });

    it("handles an empty recommendation response", async () => {
        const service = mockRecommendations(
            createEmptyRecommendations(),
        );

        const { client } = setup({
            productId: recommendationProductId,
        });

        await waitFor(() => {
            expect(service).toHaveBeenCalled();

            expect(
                client.getQueryState(
                    recommendationKeys.context({
                        productId: recommendationProductId,
                    }),
                )?.status,
            ).toBe("success");

            expect(
                screen.queryByText("Cargando recomendaciones"),
            ).not.toBeInTheDocument();
        });

        expect(
            screen.queryByRole("list", {
                name: "Productos complementarios",
            }),
        ).not.toBeInTheDocument();
    });

    it("recovers from a failed recommendation request", async () => {
        const service = vi.spyOn(
            recommendationService,
            "getRecommendations",
        )
            .mockRejectedValueOnce(
                new ApiError(
                    "Recommendation error",
                    404,
                    "HTTP_ERROR",
                ),
            )
            .mockResolvedValue(
                createRecommendationResponse(),
            );

        setup({
            productId: recommendationProductId,
        });

        expect(
            await screen.findByText(
                "No pudimos cargar las recomendaciones",
            ),
        ).toBeInTheDocument();

        fireEvent.click(
            screen.getByRole("button", {
                name: "Reintentar",
            }),
        );

        expect(
            await screen.findByRole("heading", {
                name: "Leche entera 900 ml",
            }),
        ).toBeInTheDocument();

        expect(service).toHaveBeenCalledTimes(2);
    });

    it("excludes the product currently displayed in the PDP", async () => {
        const valid = createRecommendation();

        mockRecommendations(
            createRecommendationResponse({
                recommendations: [
                    {
                        ...valid,

                        product: {
                            ...valid.product,
                            id: recommendationProductId,
                            name: "Current product",
                        },
                    },
                    valid,
                ],
            }),
        );

        setup({
            productId: recommendationProductId,
        });

        expect(
            await screen.findByRole("heading", {
                name: "Leche entera 900 ml",
            }),
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Current product"),
        ).not.toBeInTheDocument();
    });

    it("excludes products already present in the cart", async () => {
        const valid = createRecommendation();

        mockRecommendations(
            createRecommendationResponse({
                recommendations: [
                    {
                        ...valid,

                        product: {
                            ...valid.product,
                            id: recommendationProductId,
                            name: "Already added product",
                        },
                    },
                    valid,
                ],
            }),
        );

        setup({
            placement: "minicart",
            cart: populatedCart(),
        });

        expect(
            await screen.findByRole("heading", {
                name: "Leche entera 900 ml",
            }),
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Already added product"),
        ).not.toBeInTheDocument();
    });

    it("excludes unavailable products", async () => {
        const valid = createRecommendation();

        mockRecommendations(
            createRecommendationResponse({
                recommendations: [
                    {
                        ...valid,

                        product: {
                            ...valid.product,
                            id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
                            name: "Unavailable product",
                            available: false,
                        },
                    },
                    valid,
                ],
            }),
        );

        setup({
            productId: recommendationProductId,
        });

        expect(
            await screen.findByRole("heading", {
                name: "Leche entera 900 ml",
            }),
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Unavailable product"),
        ).not.toBeInTheDocument();
    });

    it("suspends recommendation requests while the cart is loading", () => {
        const service = mockRecommendations();

        setup({
            productId: recommendationProductId,

            cart: {
                ...populatedCart(),
                isLoading: true,
            },
        });

        expect(service).not.toHaveBeenCalled();
    });

    it("suspends recommendation requests during cart mutations", () => {
        const service = mockRecommendations();

        setup({
            placement: "minicart",

            cart: {
                ...populatedCart(),
                isMutating: true,
            },
        });

        expect(service).not.toHaveBeenCalled();
    });
});

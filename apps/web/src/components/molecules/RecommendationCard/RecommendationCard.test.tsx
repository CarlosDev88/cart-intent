import {
    afterEach,
    describe,
    expect,
    it,
} from "vitest";

import {
    cleanup,
    fireEvent,
    render,
    screen,
} from "@testing-library/react";

import {
    MemoryRouter,
    useLocation,
} from "react-router-dom";

import { CartContext } from "../../../contexts/cart.context";

import { createCartContext } from "../../../test/fixtures/cart-context.fixture";

import {
    createCartItem,
    createOrderForm,
} from "../../../test/fixtures/cart.fixture";

import {
    createRecommendation,
    recommendationCartId,
    recommendedProductId,
    recommendedSkuId,
} from "../../../test/fixtures/recommendation.fixture";

import { RecommendationCard } from "./RecommendationCard";

afterEach(cleanup);

type CartOverrides = Partial<
    ReturnType<typeof createCartContext>
>;

function LocationProbe() {
    const location = useLocation();

    return (
        <output data-testid="location">
            {location.pathname}
            {location.search}
        </output>
    );
}

// Utilizamos el contexto real con acciones simuladas.
// No necesitamos consultar el backend desde estas pruebas.

function setup(
    recommendation = createRecommendation(),
    placement: "pdp" | "minicart" = "pdp",
    overrides: CartOverrides = {},
) {
    const cart = createCartContext(overrides);

    const initialUrl = cart.orderFormId
        ? `/?orderFormId=${cart.orderFormId}`
        : "/";

    render(
        <MemoryRouter initialEntries={[initialUrl]}>
            <CartContext.Provider value={cart}>
                <RecommendationCard
                    recommendation={recommendation}
                    placement={placement}
                />

                <LocationProbe />
            </CartContext.Provider>
        </MemoryRouter>,
    );

    return cart;
}

describe("RecommendationCard", () => {
    it("renders the product name and current price", () => {
        setup();

        expect(
            screen.getByRole("heading", {
                name: "Leche entera 900 ml",
            }),
        ).toBeInTheDocument();

        expect(
            screen.getByText(/3\.150/),
        ).toBeInTheDocument();
    });

    it("renders the previous price when a discount exists", () => {
        setup();

        expect(
            screen.getByText(/3\.500/),
        ).toBeInTheDocument();
    });

    it("does not render a previous price without a discount", () => {
        const recommendation = createRecommendation();

        setup({
            ...recommendation,
            product: {
                ...recommendation.product,
                listPrice: 3000,
            },
        });

        expect(
            screen.queryByText(/3\.000/),
        ).not.toBeInTheDocument();
    });

    it("explains why the product was recommended", () => {
        setup();

        expect(
            screen.getByText("Complementa tu desayuno"),
        ).toBeInTheDocument();
    });

    it("links to the recommended product detail", () => {
        setup();

        expect(
            screen.getByRole("link", {
                name: "Leche entera 900 ml",
            }),
        ).toHaveAttribute(
            "href",
            `/producto/${recommendedProductId}`,
        );
    });

    it("preserves the cart identifier in product links", () => {
        setup(
            createRecommendation(),
            "minicart",
            {
                orderFormId: recommendationCartId,
            },
        );

        expect(
            screen.getByRole("link", {
                name: "Leche entera 900 ml",
            }),
        ).toHaveAttribute(
            "href",
            `/producto/${recommendedProductId}?orderFormId=${recommendationCartId}`,
        );
    });

    it("adds a single-SKU product directly to the cart", () => {
        const cart = setup();

        fireEvent.click(
            screen.getByRole("button", {
                name: "Agregar Leche entera 900 ml al carrito",
            }),
        );

        expect(cart.addItem).toHaveBeenCalledWith(
            recommendedSkuId,
            1,
        );
    });

    it("navigates to product detail when SKU selection is required", () => {
        const recommendation = createRecommendation();

        const cart = setup(
            {
                ...recommendation,
                product: {
                    ...recommendation.product,
                    skuCount: 3,
                    defaultSkuId: null,
                },
            },
            "minicart",
            {
                orderFormId: recommendationCartId,
            },
        );

        fireEvent.click(
            screen.getByRole("button", {
                name: "Elegir opciones de Leche entera 900 ml",
            }),
        );

        expect(cart.addItem).not.toHaveBeenCalled();
        expect(cart.closeCart).toHaveBeenCalledTimes(1);

        expect(
            screen.getByTestId("location"),
        ).toHaveTextContent(
            `/producto/${recommendedProductId}?orderFormId=${recommendationCartId}`,
        );
    });

    it("closes the minicart when navigating through a recommendation", () => {
        const cart = setup(
            createRecommendation(),
            "minicart",
        );

        fireEvent.click(
            screen.getByRole("link", {
                name: "Leche entera 900 ml",
            }),
        );

        expect(cart.closeCart).toHaveBeenCalledTimes(1);

        expect(
            screen.getByTestId("location"),
        ).toHaveTextContent(
            `/producto/${recommendedProductId}`,
        );
    });

    it("does not close the minicart when adding directly", () => {
        const cart = setup(
            createRecommendation(),
            "minicart",
        );

        fireEvent.click(
            screen.getByRole("button", {
                name: "Agregar Leche entera 900 ml al carrito",
            }),
        );

        expect(cart.addItem).toHaveBeenCalledWith(
            recommendedSkuId,
            1,
        );

        expect(cart.closeCart).not.toHaveBeenCalled();
    });

    it("disables unavailable recommendations", () => {
        const recommendation = createRecommendation();

        const cart = setup({
            ...recommendation,
            product: {
                ...recommendation.product,
                available: false,
            },
        });

        const button = screen.getByRole("button", {
            name: /Agotado/,
        });

        expect(button).toBeDisabled();

        fireEvent.click(button);

        expect(cart.addItem).not.toHaveBeenCalled();
    });

    it("prevents adding a product already present in the cart", () => {
        const cart = setup(
            createRecommendation(),
            "pdp",
            {
                orderFormId: recommendationCartId,

                orderForm: createOrderForm({
                    orderFormId: recommendationCartId,

                    items: [
                        createCartItem({
                            productId: recommendedProductId,
                            skuId: recommendedSkuId,
                        }),
                    ],
                }),
            },
        );

        const button = screen.getByRole("button", {
            name: /En el carrito/,
        });

        expect(button).toBeDisabled();

        fireEvent.click(button);

        expect(cart.addItem).not.toHaveBeenCalled();
    });

    it("disables purchases while the cart is loading", () => {
        setup(
            createRecommendation(),
            "pdp",
            { isLoading: true },
        );

        expect(
            screen.getByRole("button", {
                name: "Agregar Leche entera 900 ml al carrito",
            }),
        ).toBeDisabled();
    });

    it("disables purchases during an active cart mutation", () => {
        setup(
            createRecommendation(),
            "minicart",
            { isMutating: true },
        );

        expect(
            screen.getByRole("button", {
                name: "Agregar Leche entera 900 ml al carrito",
            }),
        ).toBeDisabled();
    });

    it("disables purchases when the existing cart could not be recovered", () => {
        setup(
            createRecommendation(),
            "pdp",
            {
                orderFormId: recommendationCartId,
                orderForm: undefined,
                hasLoadError: true,
            },
        );

        expect(
            screen.getByRole("button", {
                name: "Agregar Leche entera 900 ml al carrito",
            }),
        ).toBeDisabled();
    });
});

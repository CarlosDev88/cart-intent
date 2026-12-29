import type { ReactNode } from "react";

import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    act,
    cleanup,
    renderHook,
} from "@testing-library/react";

import {
    QueryClient,
    QueryClientProvider,
} from "@tanstack/react-query";

import { useCartMutation } from "./useCartMutation";

import { cartService } from "../services/cart.service";
import { cartKeys } from "../queries/cart.keys";
import { recommendationKeys } from "../queries/recommendation.keys";

import {
    createCartItem,
    createOrderForm,
} from "../test/fixtures/cart.fixture";

import {
    createRecommendationResponse,
    recommendationCartId,
    otherRecommendationCartId,
    recommendationProductId,
    recommendedSkuId,
} from "../test/fixtures/recommendation.fixture";

const clients: QueryClient[] = [];

afterEach(() => {
    cleanup();

    clients.forEach((client) => client.clear());
    clients.length = 0;

    vi.restoreAllMocks();
});

function setup() {
    const client = new QueryClient({
        defaultOptions: {
            queries: {
                retry: false,
                gcTime: Infinity,
            },
            mutations: {
                retry: false,
            },
        },
    });

    clients.push(client);

    const previous = createOrderForm({
        orderFormId: recommendationCartId,
        items: [
            createCartItem({
                skuId: recommendedSkuId,
                quantity: 1,
            }),
        ],
    });

    const confirmed = createOrderForm({
        orderFormId: recommendationCartId,
        items: [
            createCartItem({
                skuId: recommendedSkuId,
                quantity: 2,
            }),
        ],
    });

    const cartKey = recommendationKeys.context({
        orderFormId: recommendationCartId,
    });

    const combinedKey = recommendationKeys.context({
        orderFormId: recommendationCartId,
        productId: recommendationProductId,
    });

    const otherCartKey = recommendationKeys.context({
        orderFormId: otherRecommendationCartId,
    });

    const productKey = recommendationKeys.context({
        productId: recommendationProductId,
    });

    const response = createRecommendationResponse();

    client.setQueryData(
        cartKeys.detail(recommendationCartId),
        previous,
    );

    client.setQueryData(cartKey, response);
    client.setQueryData(combinedKey, response);
    client.setQueryData(otherCartKey, response);
    client.setQueryData(productKey, response);

    function Wrapper({
        children,
    }: {
        children: ReactNode;
    }) {
        return (
            <QueryClientProvider client={client}>
                {children}
            </QueryClientProvider>
        );
    }

    const { result } = renderHook(
        () => useCartMutation({
            onCreated: vi.fn(),
        }),
        { wrapper: Wrapper },
    );

    async function updateQuantity() {
        await act(async () => {
            await result.current.setQuantity({
                orderFormId: recommendationCartId,
                skuId: recommendedSkuId,
                quantity: 2,
            });
        });
    }

    return {
        client,
        previous,
        confirmed,
        cartKey,
        combinedKey,
        otherCartKey,
        productKey,
        updateQuantity,
    };
}

describe("Cart recommendation invalidation", () => {
    it("cancels recommendation queries before modifying the cart", async () => {
        const {
            client,
            confirmed,
            updateQuantity,
        } = setup();

        const cancelQueries = vi.spyOn(
            client,
            "cancelQueries",
        );

        const patch = vi.spyOn(
            cartService,
            "setItemQuantity",
        ).mockImplementation(async () => {
            expect(cancelQueries).toHaveBeenCalledWith({
                queryKey: recommendationKeys.forCart(
                    recommendationCartId,
                ),
            });

            return confirmed;
        });

        await updateQuantity();

        expect(patch).toHaveBeenCalledWith(
            recommendationCartId,
            recommendedSkuId,
            2,
        );
    });

    it("invalidates cart and combined recommendations after confirmation", async () => {
        const {
            client,
            confirmed,
            cartKey,
            combinedKey,
            updateQuantity,
        } = setup();

        vi.spyOn(
            cartService,
            "setItemQuantity",
        ).mockResolvedValue(confirmed);

        await updateQuantity();

        expect(
            client.getQueryState(cartKey)?.isInvalidated,
        ).toBe(true);

        expect(
            client.getQueryState(combinedKey)?.isInvalidated,
        ).toBe(true);

        expect(
            client.getQueryData(
                cartKeys.detail(recommendationCartId),
            ),
        ).toEqual(confirmed);
    });

    it("does not invalidate unrelated recommendation contexts", async () => {
        const {
            client,
            confirmed,
            otherCartKey,
            productKey,
            updateQuantity,
        } = setup();

        vi.spyOn(
            cartService,
            "setItemQuantity",
        ).mockResolvedValue(confirmed);

        await updateQuantity();

        expect(
            client.getQueryState(otherCartKey)?.isInvalidated,
        ).toBe(false);

        expect(
            client.getQueryState(productKey)?.isInvalidated,
        ).toBe(false);
    });

    it("preserves recommendation data when the cart mutation fails", async () => {
        const {
            client,
            previous,
            cartKey,
            combinedKey,
            updateQuantity,
        } = setup();

        const previousRecommendations =
            client.getQueryData(cartKey);

        vi.spyOn(
            cartService,
            "setItemQuantity",
        ).mockRejectedValue(
            new Error("Inventory rejection"),
        );

        await updateQuantity();

        expect(
            client.getQueryData(
                cartKeys.detail(recommendationCartId),
            ),
        ).toEqual(previous);

        expect(
            client.getQueryData(cartKey),
        ).toEqual(previousRecommendations);

        expect(
            client.getQueryState(cartKey)?.isInvalidated,
        ).toBe(false);

        expect(
            client.getQueryState(combinedKey)?.isInvalidated,
        ).toBe(false);
    });
});

import type { ReactNode } from "react";

import {
    QueryClient,
    QueryClientProvider,
} from "@tanstack/react-query";

import {
    act,
    renderHook,
    waitFor,
} from "@testing-library/react";

import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import type { OrderForm } from "@cart-intent/shared";

import { useCartMutation } from "./useCartMutation";
import { cartService } from "../services/cart.service";
import { ApiError } from "../services/api-client";
import { cartKeys } from "../queries/cart.keys";

import {
    createCartItem,
    createOrderForm,
    orderFormId,
    skuId,
    otherSkuId,
} from "../test/fixtures/cart.fixture";

function setup(previous?: OrderForm) {
    const client = new QueryClient({
        defaultOptions: {
            queries: {
                retry: false,
                gcTime: Infinity,
            },
            mutations: {
                retry: false,
                gcTime: Infinity,
            },
        },
    });

    if (previous) {
        client.setQueryData(
            cartKeys.detail(previous.orderFormId),
            previous,
        );
    }

    const onCreated = vi.fn();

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

    const hook = renderHook(
        () => useCartMutation({ onCreated }),
        { wrapper: Wrapper },
    );

    return {
        ...hook,
        client,
        onCreated,
    };
}

function deferredResponse() {
    let resolve!: (value: OrderForm) => void;

    const promise = new Promise<OrderForm>((complete) => {
        resolve = complete;
    });

    return { promise, resolve };
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe("useCartMutation", () => {
    it("creates an order form before adding the first SKU", async () => {
        const empty = createOrderForm();

        const confirmed = createOrderForm({
            items: [createCartItem({ quantity: 1 })],
        });

        const create = vi.spyOn(
            cartService,
            "create",
        ).mockResolvedValue(empty);

        const patch = vi.spyOn(
            cartService,
            "setItemQuantity",
        ).mockResolvedValue(confirmed);

        const { result, client, onCreated } = setup();

        await act(async () => {
            await result.current.setQuantity({
                orderFormId: null,
                skuId,
                quantity: 1,
                newItem: createCartItem(),
            });
        });

        expect(create).toHaveBeenCalledTimes(1);

        expect(onCreated).toHaveBeenCalledWith(
            orderFormId,
        );

        expect(patch).toHaveBeenCalledTimes(1);
        expect(patch.mock.calls[0].slice(0, 3)).toEqual([
            orderFormId,
            skuId,
            1,
        ]);

        expect(
            client.getQueryData(cartKeys.detail(orderFormId)),
        ).toEqual(confirmed);
    });

    it("reuses an existing empty order form", async () => {
        const previous = createOrderForm();

        const confirmed = createOrderForm({
            items: [createCartItem({ quantity: 1 })],
        });

        const create = vi.spyOn(cartService, "create");

        vi.spyOn(
            cartService,
            "setItemQuantity",
        ).mockResolvedValue(confirmed);

        const { result, client, onCreated } = setup(previous);

        await act(async () => {
            await result.current.setQuantity({
                orderFormId,
                skuId,
                quantity: 1,
                newItem: createCartItem(),
            });
        });

        expect(create).not.toHaveBeenCalled();
        expect(onCreated).not.toHaveBeenCalled();

        expect(
            client.getQueryData(cartKeys.detail(orderFormId)),
        ).toEqual(confirmed);
    });

    it("recovers the existing cart when the cache is empty", async () => {
        const previous = createOrderForm({
            items: [createCartItem()],
        });

        const confirmed = createOrderForm({
            items: [createCartItem({ quantity: 3 })],
        });

        const get = vi.spyOn(
            cartService,
            "getById",
        ).mockResolvedValue(previous);

        vi.spyOn(
            cartService,
            "setItemQuantity",
        ).mockResolvedValue(confirmed);

        const { result, client } = setup();

        await act(async () => {
            await result.current.setQuantity({
                orderFormId,
                skuId,
                quantity: 3,
            });
        });

        expect(get).toHaveBeenCalledTimes(1);

        expect(
            client.getQueryData(cartKeys.detail(orderFormId)),
        ).toEqual(confirmed);
    });

    it("updates shared quantities before the server responds", async () => {
        const previous = createOrderForm({
            items: [createCartItem()],
        });

        const confirmed = createOrderForm({
            items: [createCartItem({ quantity: 4 })],
        });

        const response = deferredResponse();

        vi.spyOn(
            cartService,
            "setItemQuantity",
        ).mockReturnValue(response.promise);

        const { result, client } = setup(previous);

        let operation: Promise<unknown> | undefined;

        act(() => {
            operation = result.current.setQuantity({
                orderFormId,
                skuId,
                quantity: 4,
            });
        });

        try {
            await waitFor(() => {
                expect(
                    client.getQueryData(
                        cartKeys.detail(orderFormId),
                    ),
                ).toMatchObject({
                    totalQuantity: 4,
                    value: 20000,
                });
            });

            expect(result.current.isPending).toBe(true);
        } finally {
            await act(async () => {
                response.resolve(confirmed);
                await operation;
            });
        }

        expect(
            client.getQueryData(cartKeys.detail(orderFormId)),
        ).toEqual(confirmed);
    });

    it("restores the previous snapshot when the server rejects an update", async () => {
        const previous = createOrderForm({
            items: [createCartItem()],
        });

        vi.spyOn(
            cartService,
            "setItemQuantity",
        ).mockRejectedValue(
            new ApiError(
                "Inventario insuficiente.",
                409,
                "INSUFFICIENT_STOCK",
            ),
        );

        const { result, client } = setup(previous);

        await act(async () => {
            await result.current.setQuantity({
                orderFormId,
                skuId,
                quantity: 5,
            });
        });

        expect(
            client.getQueryData(cartKeys.detail(orderFormId)),
        ).toEqual(previous);

        await waitFor(() => {
            expect(result.current.error).toMatchObject({
                code: "INSUFFICIENT_STOCK",
            });
        });
    });

    it("accepts the server response as authoritative", async () => {
        const previous = createOrderForm({
            items: [createCartItem()],
        });

        const confirmed = createOrderForm({
            items: [
                createCartItem({
                    quantity: 3,
                    price: 5200,
                }),
            ],
        });

        vi.spyOn(
            cartService,
            "setItemQuantity",
        ).mockResolvedValue(confirmed);

        const { result, client } = setup(previous);

        await act(async () => {
            await result.current.setQuantity({
                orderFormId,
                skuId,
                quantity: 3,
            });
        });

        expect(
            client.getQueryData(cartKeys.detail(orderFormId)),
        ).toEqual(confirmed);

        expect(
            client.getQueryData<OrderForm>(
                cartKeys.detail(orderFormId),
            )?.value,
        ).toBe(15600);
    });

    it("prevents overlapping mutations", async () => {
        const previous = createOrderForm({
            items: [createCartItem()],
        });

        const confirmed = createOrderForm({
            items: [createCartItem({ quantity: 3 })],
        });

        const response = deferredResponse();

        const patch = vi.spyOn(
            cartService,
            "setItemQuantity",
        ).mockReturnValue(response.promise);

        const { result } = setup(previous);

        let operation: Promise<unknown> | undefined;

        act(() => {
            operation = result.current.setQuantity({
                orderFormId,
                skuId,
                quantity: 3,
            });
        });

        try {
            await waitFor(() => {
                expect(patch).toHaveBeenCalledTimes(1);
            });

            act(() => {
                void result.current.setQuantity({
                    orderFormId,
                    skuId: otherSkuId,
                    quantity: 1,
                });
            });

            expect(patch).toHaveBeenCalledTimes(1);
        } finally {
            await act(async () => {
                response.resolve(confirmed);
                await operation;
            });
        }
    });

    it("retains the identifier after removing the last item", async () => {
        const previous = createOrderForm({
            items: [createCartItem()],
        });

        const confirmed = createOrderForm();

        vi.spyOn(
            cartService,
            "setItemQuantity",
        ).mockResolvedValue(confirmed);

        const { result, client, onCreated } = setup(previous);

        await act(async () => {
            await result.current.setQuantity({
                orderFormId,
                skuId,
                quantity: 0,
            });
        });

        expect(
            client.getQueryData(cartKeys.detail(orderFormId)),
        ).toMatchObject({
            orderFormId,
            items: [],
            totalQuantity: 0,
            value: 0,
        });

        expect(onCreated).not.toHaveBeenCalled();
    });

    it("does not create a cart when removing from a nonexistent cart", async () => {
        const create = vi.spyOn(cartService, "create");
        const patch = vi.spyOn(cartService, "setItemQuantity");

        const { result } = setup();

        await act(async () => {
            await result.current.setQuantity({
                orderFormId: null,
                skuId,
                quantity: 0,
            });
        });

        expect(create).not.toHaveBeenCalled();
        expect(patch).not.toHaveBeenCalled();
    });
});

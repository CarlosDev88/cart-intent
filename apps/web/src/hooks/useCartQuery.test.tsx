import type { ReactNode } from "react";

import {
    QueryClient,
    QueryClientProvider,
} from "@tanstack/react-query";

import {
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

import { useCartQuery } from "./useCartQuery";
import { cartService } from "../services/cart.service";
import { ApiError } from "../services/api-client";

import {
    createCartItem,
    createOrderForm,
    orderFormId,
    otherOrderFormId,
} from "../test/fixtures/cart.fixture";

function createWrapper() {
    const client = new QueryClient({
        defaultOptions: {
            queries: {
                retry: false,
                gcTime: Infinity,
            },
        },
    });

    return function Wrapper({
        children,
    }: {
        children: ReactNode;
    }) {
        return (
            <QueryClientProvider client={client}>
                {children}
            </QueryClientProvider>
        );
    };
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe("useCartQuery", () => {
    it("does not request a cart without an identifier", () => {
        const request = vi.spyOn(cartService, "getById");

        renderHook(
            () => useCartQuery(null, false),
            { wrapper: createWrapper() },
        );

        expect(request).not.toHaveBeenCalled();
    });

    it("retrieves the cart associated with the URL", async () => {
        const expected = createOrderForm({
            items: [createCartItem()],
        });

        const request = vi.spyOn(
            cartService,
            "getById",
        ).mockResolvedValue(expected);

        const { result } = renderHook(
            () => useCartQuery(orderFormId, false),
            { wrapper: createWrapper() },
        );

        await waitFor(() => {
            expect(result.current.data).toEqual(expected);
        });

        expect(request).toHaveBeenCalledWith(
            orderFormId,
            expect.any(AbortSignal),
        );
    });

    it("disables automatic requests during a mutation", () => {
        const request = vi.spyOn(cartService, "getById");

        renderHook(
            () => useCartQuery(orderFormId, true),
            { wrapper: createWrapper() },
        );

        expect(request).not.toHaveBeenCalled();
    });

    it("retrieves a different cart when its identifier changes", async () => {
        const first = createOrderForm();
        const second = createOrderForm({
            orderFormId: otherOrderFormId,
            items: [createCartItem()],
        });

        vi.spyOn(
            cartService,
            "getById",
        ).mockImplementation(async (id) =>
            id === orderFormId ? first : second,
        );

        const { result, rerender } = renderHook(
            ({ id }) => useCartQuery(id, false),
            {
                initialProps: { id: orderFormId },
                wrapper: createWrapper(),
            },
        );

        await waitFor(() => {
            expect(result.current.data).toEqual(first);
        });

        rerender({ id: otherOrderFormId });

        await waitFor(() => {
            expect(result.current.data).toEqual(second);
        });
    });

    it("does not retry a nonexistent order form", async () => {
        const request = vi.spyOn(
            cartService,
            "getById",
        ).mockRejectedValue(
            new ApiError(
                "El carrito no existe.",
                404,
                "ORDER_FORM_NOT_FOUND",
            ),
        );

        const { result } = renderHook(
            () => useCartQuery(orderFormId, false),
            { wrapper: createWrapper() },
        );

        await waitFor(() => {
            expect(result.current.isError).toBe(true);
        });

        expect(request).toHaveBeenCalledTimes(1);
    });
});

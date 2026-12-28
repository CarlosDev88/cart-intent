import {
    afterEach, describe, expect, it, vi,
} from "vitest";

import {
    cleanup, renderHook, waitFor,
} from "@testing-library/react";

import {
    QueryClient,
    QueryClientProvider,
} from "@tanstack/react-query";

import type { PropsWithChildren } from "react";
import type { ProductDetail } from "@cart-intent/shared";

import { catalogService } from "../services/catalog.service";
import { ApiError } from "../services/api-client";

import {
    createProductDetail,
    productId,
    otherProductId,
} from "../test/fixtures/product-detail.fixture";

import { useProductDetail } from "./useProductDetail";

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

function createWrapper() {
    const client = new QueryClient({
        defaultOptions: {
            queries: {
                retry: false,
                retryDelay: 0,
                gcTime: 0,
            },
        },
    });

    return function Wrapper({ children }: PropsWithChildren) {
        return (
            <QueryClientProvider client={client}>
                {children}
            </QueryClientProvider>
        );
    };
}

describe("Product detail query", () => {
    it.each([undefined, "", "invalid"])(
        "rejects invalid product ID %s",
        (id) => {
            const mock = vi.spyOn(
                catalogService,
                "getProductById",
            );

            const { result } = renderHook(
                () => useProductDetail(id),
                { wrapper: createWrapper() },
            );

            expect(result.current.invalidId).toBe(true);
            expect(mock).not.toHaveBeenCalled();
        },
    );

    it("requests and returns the product detail", async () => {
        const product = createProductDetail();

        const mock = vi.spyOn(
            catalogService,
            "getProductById",
        ).mockResolvedValue(product);

        const { result } = renderHook(
            () => useProductDetail(productId),
            { wrapper: createWrapper() },
        );

        await waitFor(() =>
            expect(result.current.data).toEqual(product),
        );

        expect(mock).toHaveBeenCalledWith(
            productId,
            expect.anything(),
        );
    });

    it("does not retry a missing product", async () => {
        const mock = vi.spyOn(
            catalogService,
            "getProductById",
        ).mockRejectedValue(
            new ApiError("Missing", 404, "PRODUCT_NOT_FOUND"),
        );

        const { result } = renderHook(
            () => useProductDetail(productId),
            { wrapper: createWrapper() },
        );

        await waitFor(() =>
            expect(result.current.notFound).toBe(true),
        );

        expect(mock).toHaveBeenCalledTimes(1);
    });

    it("retries a transient failure once", async () => {
        const product = createProductDetail();

        const mock = vi.spyOn(
            catalogService,
            "getProductById",
        )
            .mockRejectedValueOnce(new Error("Network"))
            .mockResolvedValueOnce(product);

        const { result } = renderHook(
            () => useProductDetail(productId),
            { wrapper: createWrapper() },
        );

        await waitFor(() =>
            expect(result.current.data).toEqual(product),
        );

        expect(mock).toHaveBeenCalledTimes(2);
    });

    it("does not display stale product information", async () => {
        const product = createProductDetail();

        vi.spyOn(catalogService, "getProductById")
            .mockImplementation((id) =>
                id === productId
                    ? Promise.resolve(product)
                    : new Promise<ProductDetail>(() => {}),
            );

        const { result, rerender } = renderHook(
            ({ id }) => useProductDetail(id),
            {
                wrapper: createWrapper(),
                initialProps: { id: productId },
            },
        );

        await waitFor(() =>
            expect(result.current.data).toEqual(product),
        );

        rerender({ id: otherProductId });

        expect(result.current.data).toBeUndefined();
        expect(result.current.isPending).toBe(true);
    });

    it("cancels old product requests", async () => {
        let oldSignal: AbortSignal | undefined;

        vi.spyOn(catalogService, "getProductById")
            .mockImplementation((id, signal) => {
                if (id === productId) {
                    oldSignal = signal;

                    return new Promise<ProductDetail>(() => {});
                }

                return Promise.resolve(
                    createProductDetail({
                        id: otherProductId,
                    }),
                );
            });

        const { result, rerender } = renderHook(
            ({ id }) => useProductDetail(id),
            {
                wrapper: createWrapper(),
                initialProps: { id: productId },
            },
        );

        await waitFor(() =>
            expect(oldSignal).toBeDefined(),
        );

        rerender({ id: otherProductId });

        await waitFor(() =>
            expect(oldSignal?.aborted).toBe(true),
        );

        await waitFor(() =>
            expect(result.current.data?.id).toBe(otherProductId),
        );
    });
});

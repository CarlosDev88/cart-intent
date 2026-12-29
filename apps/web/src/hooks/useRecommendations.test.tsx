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
    renderHook,
    waitFor,
} from "@testing-library/react";

import {
    QueryClient,
    QueryClientProvider,
} from "@tanstack/react-query";

import type {
    RecommendationQuery,
    RecommendationResponse,
} from "@cart-intent/shared";

import { useRecommendations } from "./useRecommendations";
import { recommendationService } from "../services/recommendation.service";
import { ApiError } from "../services/api-client";

import {
    createRecommendationResponse,
    createEmptyRecommendations,
    recommendationProductId,
    recommendedProductId,
    recommendationCartId,
} from "../test/fixtures/recommendation.fixture";

const clients: QueryClient[] = [];

afterEach(() => {
    cleanup();

    clients.forEach((client) => client.clear());
    clients.length = 0;

    vi.restoreAllMocks();
});

function createWrapper() {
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

describe("useRecommendations", () => {
    it("loads recommendations for a product", async () => {
        const response = createRecommendationResponse();

        const service = vi.spyOn(
            recommendationService,
            "getRecommendations",
        ).mockResolvedValue(response);

        const context = {
            productId: recommendationProductId,
        };

        const { result } = renderHook(
            () => useRecommendations(context),
            { wrapper: createWrapper() },
        );

        await waitFor(() => {
            expect(result.current.isSuccess).toBe(true);
        });

        expect(result.current.data).toEqual(response);

        expect(service).toHaveBeenCalledWith(
            context,
            expect.any(AbortSignal),
        );
    });

    it("loads recommendations for a cart", async () => {
        const response = createRecommendationResponse();

        const service = vi.spyOn(
            recommendationService,
            "getRecommendations",
        ).mockResolvedValue(response);

        const context = {
            orderFormId: recommendationCartId,
        };

        const { result } = renderHook(
            () => useRecommendations(context),
            { wrapper: createWrapper() },
        );

        await waitFor(() => {
            expect(result.current.data).toEqual(response);
        });

        expect(service).toHaveBeenCalledWith(
            context,
            expect.any(AbortSignal),
        );
    });

    it("does not request recommendations without context", () => {
        const service = vi.spyOn(
            recommendationService,
            "getRecommendations",
        ).mockResolvedValue(
            createRecommendationResponse(),
        );

        const { result } = renderHook(
            () => useRecommendations({}),
            { wrapper: createWrapper() },
        );

        expect(result.current.fetchStatus).toBe("idle");
        expect(service).not.toHaveBeenCalled();
    });

    it("does not request recommendations when disabled", () => {
        const service = vi.spyOn(
            recommendationService,
            "getRecommendations",
        ).mockResolvedValue(
            createRecommendationResponse(),
        );

        const { result } = renderHook(
            () => useRecommendations({
                productId: recommendationProductId,
            }, false),
            { wrapper: createWrapper() },
        );

        expect(result.current.fetchStatus).toBe("idle");
        expect(service).not.toHaveBeenCalled();
    });

    it("requests recommendations after being enabled", async () => {
        const response = createRecommendationResponse();

        const service = vi.spyOn(
            recommendationService,
            "getRecommendations",
        ).mockResolvedValue(response);

        const { result, rerender } = renderHook(
            ({ enabled }) => useRecommendations({
                productId: recommendationProductId,
            }, enabled),
            {
                initialProps: { enabled: false },
                wrapper: createWrapper(),
            },
        );

        expect(service).not.toHaveBeenCalled();

        rerender({ enabled: true });

        await waitFor(() => {
            expect(result.current.data).toEqual(response);
        });
    });

    it("exposes a loading state while requesting recommendations", async () => {
        const service = vi.spyOn(
            recommendationService,
            "getRecommendations",
        );

        service.mockImplementation(
            () => new Promise<RecommendationResponse>(() => undefined),
        );

        const { result } = renderHook(
            () => useRecommendations({
                productId: recommendationProductId,
            }),
            { wrapper: createWrapper() },
        );

        await waitFor(() => {
            expect(service).toHaveBeenCalledTimes(1);
        });

        expect(result.current.isPending).toBe(true);
        expect(result.current.isFetching).toBe(true);
    });

    it("treats an empty response as a successful query", async () => {
        const response = createEmptyRecommendations();

        vi.spyOn(
            recommendationService,
            "getRecommendations",
        ).mockResolvedValue(response);

        const { result } = renderHook(
            () => useRecommendations({
                productId: recommendationProductId,
            }),
            { wrapper: createWrapper() },
        );

        await waitFor(() => {
            expect(result.current.isSuccess).toBe(true);
        });

        expect(result.current.data?.recommendations)
            .toEqual([]);
    });

    it("does not retry client errors", async () => {
        const error = new ApiError(
            "Product not found",
            404,
            "PRODUCT_NOT_FOUND",
        );

        const service = vi.spyOn(
            recommendationService,
            "getRecommendations",
        ).mockRejectedValue(error);

        const { result } = renderHook(
            () => useRecommendations({
                productId: recommendationProductId,
            }),
            { wrapper: createWrapper() },
        );

        await waitFor(() => {
            expect(result.current.isError).toBe(true);
        });

        expect(result.current.error).toBe(error);
        expect(service).toHaveBeenCalledTimes(1);
    });

    it("retries a temporary server error", async () => {
        const response = createRecommendationResponse();

        const service = vi.spyOn(
            recommendationService,
            "getRecommendations",
        )
            .mockRejectedValueOnce(
                new ApiError(
                    "Temporary error",
                    500,
                    "HTTP_ERROR",
                ),
            )
            .mockResolvedValue(response);

        const { result } = renderHook(
            () => useRecommendations({
                productId: recommendationProductId,
            }),
            { wrapper: createWrapper() },
        );

        await waitFor(() => {
            expect(result.current.isSuccess).toBe(true);
        });

        expect(result.current.data).toEqual(response);
        expect(service).toHaveBeenCalledTimes(2);
    });

    it("discards an obsolete response when changing products", async () => {
        const previousResponse = createRecommendationResponse();
        const nextResponse = createEmptyRecommendations();

        const previous: {
            resolve: (response: RecommendationResponse) => void;
        } = {
            resolve: () => undefined,
        };

        let previousSignal: AbortSignal | undefined;

        const service = vi.spyOn(
            recommendationService,
            "getRecommendations",
        ).mockImplementation(
            (context, signal) => {
                if (
                    context.productId === recommendationProductId
                ) {
                    previousSignal = signal;

                    return new Promise<RecommendationResponse>(
                        (resolve) => {
                            previous.resolve = resolve;
                        },
                    );
                }

                return Promise.resolve(nextResponse);
            },
        );

        const { result, rerender } = renderHook(
            (context: RecommendationQuery) =>
                useRecommendations(context),
            {
                initialProps: {
                    productId: recommendationProductId,
                },
                wrapper: createWrapper(),
            },
        );

        await waitFor(() => {
            expect(service).toHaveBeenCalledTimes(1);
        });

        rerender({
            productId: recommendedProductId,
        });

        await waitFor(() => {
            expect(result.current.data).toEqual(nextResponse);
        });

        expect(previousSignal?.aborted).toBe(true);

        previous.resolve(previousResponse);

        expect(result.current.data).toEqual(nextResponse);
    });
});

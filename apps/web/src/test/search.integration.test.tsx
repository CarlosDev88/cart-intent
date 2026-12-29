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
    waitFor,
} from "@testing-library/react";

import {
    QueryClient,
    QueryClientProvider,
} from "@tanstack/react-query";

import type {
    SearchResponse,
} from "@cart-intent/shared";

import {
    createProductPage,
} from "./fixtures/catalog.fixture";

import {
    catalogService,
} from "../services/catalog.service";

import {
    searchService,
} from "../services/search.service";

import { catalogKeys } from "../queries/catalog.keys";
import { searchKeys } from "../queries/search.keys";

import { useProducts } from "../hooks/useProducts";

import {
    useSearchAutocomplete,
} from "../hooks/useSearchAutocomplete";

const clients: QueryClient[] = [];

afterEach(() => {
    cleanup();

    clients.forEach((client) => {
        client.clear();
    });

    clients.length = 0;

    vi.restoreAllMocks();
});

function createSearchResponse(
    overrides: Partial<SearchResponse> = {},
): SearchResponse {
    return {
        ...createProductPage(),

        searchMode: "hybrid",
        matchMode: "strict",

        ...overrides,
    };
}

function createWrapper() {
    const client = new QueryClient({
        defaultOptions: {
            queries: {
                retry: false,
                gcTime: 0,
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

describe("Search integration", () => {
    it("isolates search cache entries by query, filters, page and sorting", () => {
        const key = searchKeys.list("leche", 1);

        expect(key).not.toEqual(
            catalogKeys.list(1),
        );

        expect(key).not.toEqual(
            searchKeys.list("arroz", 1),
        );

        expect(key).not.toEqual(
            searchKeys.list("leche", 2),
        );

        expect(key).not.toEqual(
            searchKeys.list("leche", 1, {
                brand: ["alqueria"],
            }),
        );

        expect(key).not.toEqual(
            searchKeys.list(
                "leche",
                1,
                {},
                "price-desc",
            ),
        );
    });

    it("switches between the catalog and the search engine", async () => {
        const catalog = vi.spyOn(
            catalogService,
            "getProducts",
        ).mockResolvedValue(
            createProductPage(),
        );

        const response = createSearchResponse();

        const search = vi.spyOn(
            searchService,
            "search",
        ).mockResolvedValue(response);

        const { result, rerender } = renderHook(
            ({ query }) => useProducts(
                1,
                {},
                "default",
                query,
            ),
            {
                initialProps: {
                    query: "",
                },

                wrapper: createWrapper(),
            },
        );

        await waitFor(() => {
            expect(result.current.isSuccess).toBe(true);
        });

        expect(catalog).toHaveBeenCalledTimes(1);
        expect(search).not.toHaveBeenCalled();

        rerender({
            query: "leche",
        });

        await waitFor(() => {
            expect(result.current.data).toEqual(response);
        });

        expect(search).toHaveBeenCalledWith(
            "leche",
            1,
            expect.anything(),
            {},
            "default",
        );
    });

    it("debounces autocomplete and limits the number of displayed products", async () => {
        const fixture = createProductPage();

        const product = fixture.products[0];

        if (!product) {
            throw new Error("Missing product fixture");
        }

        const response = createSearchResponse({
            products: Array.from(
                { length: 5 },
                () => product,
            ),

            total: 5,
        });

        const search = vi.spyOn(
            searchService,
            "search",
        ).mockResolvedValue(response);

        const { result, rerender } = renderHook(
            ({ value }) =>
                useSearchAutocomplete(value, true),
            {
                initialProps: {
                    value: "le",
                },

                wrapper: createWrapper(),
            },
        );

        expect(result.current.isActive).toBe(false);
        expect(search).not.toHaveBeenCalled();

        rerender({
            value: "leche",
        });

        expect(result.current.isLoading).toBe(true);
        expect(search).not.toHaveBeenCalled();

        await waitFor(() => {
            expect(result.current.products).toHaveLength(4);
        });

        expect(search).toHaveBeenCalledTimes(1);
        expect(result.current.total).toBe(5);
    });

    it("cancels obsolete autocomplete requests and ignores late responses", async () => {
        const previousResponse = createSearchResponse({
            total: 99,
        });

        const currentResponse = createSearchResponse({
            total: 2,
        });

        let resolvePrevious:
            ((value: SearchResponse) => void) | undefined;

        const search = vi.spyOn(
            searchService,
            "search",
        ).mockImplementation((query) => {
            if (query === "leche") {
                return new Promise<SearchResponse>((resolve) => {
                    resolvePrevious = resolve;
                });
            }

            return Promise.resolve(currentResponse);
        });

        const { result, rerender } = renderHook(
            ({ value }) =>
                useSearchAutocomplete(value, true),
            {
                initialProps: {
                    value: "leche",
                },

                wrapper: createWrapper(),
            },
        );

        await waitFor(() => {
            expect(search).toHaveBeenCalledTimes(1);
        });

        const signal = search.mock.calls[0][2];

        rerender({
            value: "arroz",
        });

        expect(result.current.products).toHaveLength(0);

        await waitFor(() => {
            expect(signal?.aborted).toBe(true);
        });

        await waitFor(() => {
            expect(result.current.total).toBe(2);
        });

        await act(async () => {
            resolvePrevious?.(previousResponse);
        });

        expect(result.current.total).toBe(2);
        expect(result.current.query).toBe("arroz");
    });
});

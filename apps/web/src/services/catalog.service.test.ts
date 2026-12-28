import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import { createProductPage } from "../test/fixtures/catalog.fixture";

import { catalogService } from "./catalog.service";

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("Catalog service", () => {
    it("requests the correct page from the API", async () => {
        const response = createProductPage(2);

        const fetchMock = vi.fn<typeof fetch>()
            .mockResolvedValue(
                new Response(JSON.stringify(response), {
                    status: 200,
                }),
            );

        vi.stubGlobal("fetch", fetchMock);

        const result = await catalogService.getProducts(2);

        expect(fetchMock).toHaveBeenCalledWith(
            "/api/products?page=2",
            expect.anything(),
        );

        expect(result).toEqual(response);
    });

    it("forwards the cancellation signal", async () => {
        const controller = new AbortController();

        const fetchMock = vi.fn<typeof fetch>()
            .mockResolvedValue(
                new Response(
                    JSON.stringify(createProductPage()),
                    { status: 200 },
                ),
            );

        vi.stubGlobal("fetch", fetchMock);

        await catalogService.getProducts(
            1,
            controller.signal,
        );

        expect(fetchMock).toHaveBeenCalledWith(
            "/api/products?page=1",
            expect.objectContaining({
                signal: controller.signal,
            }),
        );
    });

    it("rejects invalid API responses", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn<typeof fetch>().mockResolvedValue(
                new Response(
                    JSON.stringify({ products: [] }),
                    { status: 200 },
                ),
            ),
        );

        await expect(
            catalogService.getProducts(1),
        ).rejects.toThrow();
    });

    it("propagates server errors", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn<typeof fetch>().mockResolvedValue(
                new Response(
                    JSON.stringify({
                        error: {
                            code: "INTERNAL_ERROR",
                            message: "Database unavailable",
                        },
                    }),
                    { status: 500 },
                ),
            ),
        );

        await expect(
            catalogService.getProducts(1),
        ).rejects.toMatchObject({
            status: 500,
            code: "INTERNAL_ERROR",
        });
    });
});

describe("Catalog service sorting", () => {
    it.each([
        "price-asc",
        "price-desc",
        "name-asc",
        "name-desc",
    ] as const)("sends sorting parameter %s", async (sort) => {
        const fetchMock = vi.fn<typeof fetch>()
            .mockResolvedValue(
                new Response(
                    JSON.stringify(createProductPage()),
                    { status: 200 },
                ),
            );

        vi.stubGlobal("fetch", fetchMock);

        await catalogService.getProducts(
            1,
            undefined,
            {},
            sort,
        );

        expect(fetchMock).toHaveBeenCalledWith(
            `/api/products?page=1&sort=${sort}`,
            expect.anything(),
        );
    });

    it("omits the default sorting parameter", async () => {
        const fetchMock = vi.fn<typeof fetch>()
            .mockResolvedValue(
                new Response(
                    JSON.stringify(createProductPage()),
                    { status: 200 },
                ),
            );

        vi.stubGlobal("fetch", fetchMock);

        await catalogService.getProducts(
            1,
            undefined,
            {},
            "default",
        );

        expect(fetchMock).toHaveBeenCalledWith(
            "/api/products?page=1",
            expect.anything(),
        );
    });

    it("combines filters, pagination, sorting and cancellation", async () => {
        const controller = new AbortController();

        const fetchMock = vi.fn<typeof fetch>()
            .mockResolvedValue(
                new Response(
                    JSON.stringify(createProductPage(2)),
                    { status: 200 },
                ),
            );

        vi.stubGlobal("fetch", fetchMock);

        await catalogService.getProducts(
            2,
            controller.signal,
            { dept: "bebidas" },
            "price-desc",
        );

        expect(fetchMock).toHaveBeenCalledWith(
            "/api/products?page=2&dept=bebidas&sort=price-desc",
            expect.objectContaining({
                signal: controller.signal,
            }),
        );
    });
});

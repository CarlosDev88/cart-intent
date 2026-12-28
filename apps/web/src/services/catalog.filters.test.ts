import {
    afterEach, describe, expect, it, vi,
} from "vitest";

import { createProductPage } from "../test/fixtures/catalog.fixture";

import { catalogService } from "./catalog.service";

afterEach(() => vi.unstubAllGlobals());

describe("Catalog service with filters", () => {
    it("sends pagination and filters to the backend", async () => {
        const fetchMock = vi.fn<typeof fetch>()
            .mockResolvedValue(
                new Response(
                    JSON.stringify(createProductPage(2)),
                    { status: 200 },
                ),
            );

        vi.stubGlobal("fetch", fetchMock);

        await catalogService.getProducts(2, undefined, {
            dept: "ropa",
            color: ["#000000"],
            sizeAttr: ["M"],
        });

        expect(fetchMock).toHaveBeenCalledWith(
            "/api/products?page=2&dept=ropa&color=%23000000&sizeAttr=M",
            expect.anything(),
        );
    });

    it("serializes multiple filters and forwards cancellation", async () => {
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
            {
                brand: ["roa", "diana"],
            },
        );

        expect(fetchMock).toHaveBeenCalledWith(
            "/api/products?page=1&brand=diana&brand=roa",
            expect.objectContaining({
                signal: controller.signal,
            }),
        );
    });
});

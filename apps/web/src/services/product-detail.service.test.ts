import {
    afterEach, describe, expect, it, vi,
} from "vitest";

import { catalogService } from "./catalog.service";
import { catalogKeys } from "../queries/catalog.keys";

import {
    createProductDetail,
    productId,
    otherProductId,
} from "../test/fixtures/product-detail.fixture";

afterEach(() => vi.unstubAllGlobals());

describe("Catalog detail service", () => {
    it("requests and validates a product detail", async () => {
        const product = createProductDetail();

        const mock = vi.fn<typeof fetch>()
            .mockResolvedValue(
                new Response(
                    JSON.stringify(product),
                    { status: 200 },
                ),
            );

        vi.stubGlobal("fetch", mock);

        expect(
            await catalogService.getProductById(productId),
        ).toEqual(product);

        expect(mock).toHaveBeenCalledWith(
            `/api/products/${productId}`,
            expect.anything(),
        );
    });

    it("forwards the cancellation signal", async () => {
        const controller = new AbortController();

        const mock = vi.fn<typeof fetch>()
            .mockResolvedValue(
                new Response(
                    JSON.stringify(createProductDetail()),
                    { status: 200 },
                ),
            );

        vi.stubGlobal("fetch", mock);

        await catalogService.getProductById(
            productId,
            controller.signal,
        );

        expect(mock).toHaveBeenCalledWith(
            `/api/products/${productId}`,
            expect.objectContaining({
                signal: controller.signal,
            }),
        );
    });

    it("rejects invalid product detail responses", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn<typeof fetch>().mockResolvedValue(
                new Response(
                    JSON.stringify({ id: productId }),
                    { status: 200 },
                ),
            ),
        );

        await expect(
            catalogService.getProductById(productId),
        ).rejects.toThrow();
    });

    it.each([404, 500])(
        "propagates HTTP %s errors",
        async (status) => {
            vi.stubGlobal(
                "fetch",
                vi.fn<typeof fetch>().mockResolvedValue(
                    new Response(
                        JSON.stringify({
                            error: {
                                code: "TEST_ERROR",
                                message: "Error",
                            },
                        }),
                        { status },
                    ),
                ),
            );

            await expect(
                catalogService.getProductById(productId),
            ).rejects.toMatchObject({
                status,
                code: "TEST_ERROR",
            });
        },
    );

    it("keeps detail and catalog cache keys independent", () => {
        expect(catalogKeys.detail(productId))
            .not.toEqual(catalogKeys.detail(otherProductId));

        expect(catalogKeys.detail(productId))
            .not.toEqual(catalogKeys.list(1));
    });
});

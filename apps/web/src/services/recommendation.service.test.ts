import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import { recommendationService } from "./recommendation.service";

import {
    createRecommendationResponse,
    createEmptyRecommendations,
    recommendationProductId,
    recommendationCartId,
} from "../test/fixtures/recommendation.fixture";

afterEach(() => {
    vi.unstubAllGlobals();
});

function mockResponse(
    payload: unknown,
    status = 200,
) {
    const fetchMock = vi.fn<typeof fetch>();

    fetchMock.mockResolvedValue(
        new Response(
            JSON.stringify(payload),
            { status },
        ),
    );

    vi.stubGlobal("fetch", fetchMock);

    return fetchMock;
}

describe("Recommendation service", () => {
    it("requests recommendations for a product", async () => {
        const response = createRecommendationResponse();
        const fetchMock = mockResponse(response);

        const result =
            await recommendationService.getRecommendations({
                productId: recommendationProductId,
            });

        expect(result).toEqual(response);

        expect(fetchMock).toHaveBeenCalledWith(
            `/api/recommendations?productId=${recommendationProductId}`,
            expect.objectContaining({
                method: "GET",
            }),
        );
    });

    it("requests recommendations for an order form", async () => {
        const response = createRecommendationResponse();
        const fetchMock = mockResponse(response);

        await recommendationService.getRecommendations({
            orderFormId: recommendationCartId,
        });

        expect(fetchMock).toHaveBeenCalledWith(
            `/api/recommendations?orderFormId=${recommendationCartId}`,
            expect.objectContaining({
                method: "GET",
            }),
        );
    });

    it("combines product and cart context", async () => {
        const fetchMock = mockResponse(
            createRecommendationResponse(),
        );

        await recommendationService.getRecommendations({
            productId: recommendationProductId,
            orderFormId: recommendationCartId,
        });

        const request = fetchMock.mock.calls[0][0];

        const url = new URL(
            String(request),
            "http://localhost",
        );

        expect(url.pathname).toBe("/api/recommendations");

        expect(url.searchParams.get("productId"))
            .toBe(recommendationProductId);

        expect(url.searchParams.get("orderFormId"))
            .toBe(recommendationCartId);
    });

    it("forwards the abort signal", async () => {
        const fetchMock = mockResponse(
            createRecommendationResponse(),
        );

        const controller = new AbortController();

        await recommendationService.getRecommendations(
            {
                productId: recommendationProductId,
            },
            controller.signal,
        );

        expect(fetchMock).toHaveBeenCalledWith(
            expect.any(String),
            expect.objectContaining({
                signal: controller.signal,
            }),
        );
    });

    it("accepts an empty recommendation response", async () => {
        const response = createEmptyRecommendations();

        mockResponse(response);

        await expect(
            recommendationService.getRecommendations({
                productId: recommendationProductId,
            }),
        ).resolves.toEqual(response);
    });

    it("accepts recommendations generated using rules", async () => {
        const response = createRecommendationResponse({
            recommendationMode: "rules",
        });

        mockResponse(response);

        await expect(
            recommendationService.getRecommendations({
                productId: recommendationProductId,
            }),
        ).resolves.toEqual(response);
    });

    it("rejects requests without context", async () => {
        const fetchMock = mockResponse(
            createRecommendationResponse(),
        );

        await expect(
            async () =>
                recommendationService.getRecommendations({}),
        ).rejects.toThrow();

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("rejects invalid product identifiers", async () => {
        const fetchMock = mockResponse(
            createRecommendationResponse(),
        );

        await expect(
            async () =>
                recommendationService.getRecommendations({
                    productId: "invalid-id",
                }),
        ).rejects.toThrow();

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("rejects invalid recommendation responses", async () => {
        mockResponse({
            recommendations: [],
            recommendationMode: "unknown",
        });

        await expect(
            recommendationService.getRecommendations({
                productId: recommendationProductId,
            }),
        ).rejects.toThrow();
    });

    it("rejects responses containing more than five recommendations", async () => {
        const response = createRecommendationResponse();

        mockResponse({
            ...response,

            recommendations: Array.from(
                { length: 6 },
                () => response.recommendations[0],
            ),
        });

        await expect(
            recommendationService.getRecommendations({
                productId: recommendationProductId,
            }),
        ).rejects.toThrow();
    });

    it.each([404, 500])(
        "preserves HTTP error %s",
        async (status) => {
            mockResponse({
                error: {
                    code: "RECOMMENDATION_ERROR",
                    message: "No recommendations available",
                },
            }, status);

            await expect(
                recommendationService.getRecommendations({
                    productId: recommendationProductId,
                }),
            ).rejects.toMatchObject({
                status,
                code: "RECOMMENDATION_ERROR",
            });
        },
    );
});

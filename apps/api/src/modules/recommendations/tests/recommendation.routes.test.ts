import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import request from "supertest";

import type {
    RecommendationResponse,
} from "@cart-intent/shared";

import { app } from "../../../app.js";

import {
    recommendationService,
    RecommendationError,
} from "../services/recommendation.service.js";

const PRODUCT_ID = "11111111-1111-4111-8111-111111111111";
const CART_ID = "22222222-2222-4222-8222-222222222222";

const emptyResponse: RecommendationResponse = {
    recommendations: [],
    recommendationMode: "none",
};

describe("Recommendation API", () => {
    beforeEach(() => {
        vi.spyOn(recommendationService, "recommend")
            .mockResolvedValue(emptyResponse);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe("Successful requests", () => {
        it("accepts a product ID as context", async () => {
            const response = await request(app)
                .get("/api/recommendations")
                .query({ productId: PRODUCT_ID });

            expect(response.status).toBe(200);
            expect(response.body).toEqual(emptyResponse);

            expect(recommendationService.recommend)
                .toHaveBeenCalledWith({
                    productId: PRODUCT_ID,
                });
        });

        it("accepts an order form ID as context", async () => {
            const response = await request(app)
                .get("/api/recommendations")
                .query({ orderFormId: CART_ID });

            expect(response.status).toBe(200);

            expect(recommendationService.recommend)
                .toHaveBeenCalledWith({
                    orderFormId: CART_ID,
                });
        });

        it("accepts combined PDP and cart context", async () => {
            const response = await request(app)
                .get("/api/recommendations")
                .query({
                    productId: PRODUCT_ID,
                    orderFormId: CART_ID,
                });

            expect(response.status).toBe(200);

            expect(recommendationService.recommend)
                .toHaveBeenCalledWith({
                    productId: PRODUCT_ID,
                    orderFormId: CART_ID,
                });
        });

        it("returns an empty response instead of HTTP 404", async () => {
            const response = await request(app)
                .get("/api/recommendations")
                .query({ productId: PRODUCT_ID });

            expect(response.status).toBe(200);
            expect(response.body.recommendations).toEqual([]);
            expect(response.body.recommendationMode).toBe("none");
        });
    });

    describe("Shared query validation", () => {
        it("rejects requests without context", async () => {
            const response = await request(app)
                .get("/api/recommendations");

            expect(response.status).toBe(400);

            expect(response.body.error.code)
                .toBe("INVALID_RECOMMENDATION_QUERY");

            expect(recommendationService.recommend)
                .not.toHaveBeenCalled();
        });

        it.each([
            "productId=invalid",
            "orderFormId=invalid",
            "productId=",
            "orderFormId=",
            `productId=${PRODUCT_ID}&orderFormId=invalid`,
            `productId=${PRODUCT_ID}&productId=${CART_ID}`,
            `orderFormId=${CART_ID}&orderFormId=${PRODUCT_ID}`,
        ])("rejects invalid query: %s", async (query) => {
            const response = await request(app)
                .get(`/api/recommendations?${query}`);

            expect(response.status).toBe(400);

            expect(response.body.error.code)
                .toBe("INVALID_RECOMMENDATION_QUERY");

            expect(recommendationService.recommend)
                .not.toHaveBeenCalled();
        });
    });

    describe("Error handling", () => {
        it("returns HTTP 404 for an unknown product", async () => {
            vi.mocked(recommendationService.recommend)
                .mockRejectedValue(new RecommendationError());

            const response = await request(app)
                .get("/api/recommendations")
                .query({ productId: PRODUCT_ID });

            expect(response.status).toBe(404);

            expect(response.body.error.code)
                .toBe("PRODUCT_NOT_FOUND");
        });

        it("returns HTTP 500 for unexpected service errors", async () => {
            vi.mocked(recommendationService.recommend)
                .mockRejectedValue(
                    new Error("Database unavailable"),
                );

            const response = await request(app)
                .get("/api/recommendations")
                .query({ productId: PRODUCT_ID });

            expect(response.status).toBe(500);
            expect(response.body).toHaveProperty("error");

            expect(JSON.stringify(response.body))
                .not.toContain("Database unavailable");
        });
    });
});
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import type { ProductSummary } from "@cart-intent/shared";

import {
    recommendationService,
    RecommendationError,
} from "../services/recommendation.service.js";

import {
    recommendationRepository,
    type MatchingIntent,
} from "../repositories/recommendation.repository.js";

import { cartService } from "../../cart/services/cart.service.js";

import * as productServiceModule from "../../catalog/services/product.service.js";

import { embeddingService } from "../../../infrastructure/embeddings/embedding.service.js";

import { EMBEDDING_MODEL_ID } from "../../../infrastructure/embeddings/embedding.config.js";

const ANCHOR_ID = "11111111-1111-4111-8111-111111111111";
const COMPLEMENT_ID = "22222222-2222-4222-8222-222222222222";
const SECOND_ID = "33333333-3333-4333-8333-333333333333";
const CART_ID = "44444444-4444-4444-8444-444444444444";
const SKU_ID = "55555555-5555-4555-8555-555555555555";
const CATEGORY_ID = "66666666-6666-4666-8666-666666666666";
const INTENT_ID = "77777777-7777-4777-8777-777777777777";

type Cart = Awaited<ReturnType<typeof cartService.getById>>;

// Creamos productos con la misma estructura comercial
// que utiliza la PLP y el componente de recomendaciones.

function createProduct(
    id = COMPLEMENT_ID,
    available = true,
): ProductSummary {
    return {
        id,
        name: "Spaghetti",
        slug: "spaghetti",
        brand: null,
        category: {
            id: CATEGORY_ID,
            name: "Pastas",
            slug: "pastas",
            parentId: null,
        },
        thumbnail: null,
        price: 5000,
        listPrice: null,
        available,
        skuCount: 1,
        defaultSkuId: available ? SKU_ID : null,
    };
}

function createCart(
    items: NonNullable<Cart>["items"] = [],
): NonNullable<Cart> {
    return {
        orderFormId: CART_ID,
        items,
        value: items.reduce(
            (total, item) => total + item.lineTotal,
            0,
        ),
        totalQuantity: items.reduce(
            (total, item) => total + item.quantity,
            0,
        ),
        currency: "COP",
        messages: [],
        createdAt: "2026-12-28T12:00:00.000Z",
        updatedAt: "2026-12-28T12:00:00.000Z",
    };
}

function createCartItem(
    productId = ANCHOR_ID,
    available = true,
): NonNullable<Cart>["items"][number] {
    return {
        skuId: SKU_ID,
        productId,
        name: "Carne molida",
        skuName: "Carne molida",
        slug: "carne-molida",
        thumbnail: null,
        attributes: {},
        quantity: 1,
        price: 10000,
        listPrice: null,
        lineTotal: 10000,
        stock: available ? 10 : 0,
        available,
    };
}

const intent: MatchingIntent = {
    id: INTENT_ID,
    key: "pasta-bolognese",
    name: "Preparar pasta boloñesa",
    description: "Carne molida con pasta",
    products: [
        {
            productId: ANCHOR_ID,
            role: "ANCHOR",
            weight: 1,
        },
        {
            productId: COMPLEMENT_ID,
            role: "COMPLEMENT",
            weight: 1,
        },
    ],
};

describe("Recommendation service", () => {
    beforeEach(() => {
        vi.spyOn(cartService, "getById")
            .mockResolvedValue(
                createCart([createCartItem()]),
            );

        vi.spyOn(
            recommendationRepository,
            "findContextProducts",
        ).mockResolvedValue([
            {
                id: ANCHOR_ID,
                name: "Carne molida",
            },
        ]);

        vi.spyOn(
            recommendationRepository,
            "findMatchingIntents",
        ).mockResolvedValue([intent]);

        vi.spyOn(
            recommendationRepository,
            "findIntentSimilarities",
        ).mockResolvedValue([
            {
                intentId: INTENT_ID,
                similarity: 0.9,
            },
        ]);

        vi.spyOn(embeddingService, "encodeQuery")
            .mockResolvedValue(
                Array<number>(384).fill(0.05),
            );

        vi.spyOn(
            productServiceModule,
            "loadProductSummaries",
        ).mockResolvedValue([
            createProduct(),
        ]);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe("Recommendation context", () => {
        it("generates recommendations from a PDP", async () => {
            const result = await recommendationService.recommend({
                productId: ANCHOR_ID,
            });

            expect(result.recommendations).toHaveLength(1);
            expect(result.recommendationMode).toBe("hybrid");

            expect(result.recommendations[0]?.product.id)
                .toBe(COMPLEMENT_ID);

            expect(cartService.getById).not.toHaveBeenCalled();
        });

        it("generates recommendations from the cart", async () => {
            const result = await recommendationService.recommend({
                orderFormId: CART_ID,
            });

            expect(cartService.getById)
                .toHaveBeenCalledWith(CART_ID);

            expect(result.recommendations).toHaveLength(1);
        });

        it("combines PDP and cart context", async () => {
            vi.mocked(
                recommendationRepository.findContextProducts,
            ).mockResolvedValue([
                { id: ANCHOR_ID, name: "Carne molida" },
                { id: SECOND_ID, name: "Tomate" },
            ]);

            await recommendationService.recommend({
                orderFormId: CART_ID,
                productId: SECOND_ID,
            });

            expect(
                recommendationRepository.findContextProducts,
            ).toHaveBeenCalledWith(
                expect.arrayContaining([
                    ANCHOR_ID,
                    SECOND_ID,
                ]),
            );
        });

        it("does not duplicate a product present in both contexts", async () => {
            await recommendationService.recommend({
                orderFormId: CART_ID,
                productId: ANCHOR_ID,
            });

            expect(
                recommendationRepository.findContextProducts,
            ).toHaveBeenCalledWith([ANCHOR_ID]);
        });

        it("returns an empty response for an empty cart", async () => {
            vi.mocked(cartService.getById)
                .mockResolvedValue(createCart());

            const result = await recommendationService.recommend({
                orderFormId: CART_ID,
            });

            expect(result).toEqual({
                recommendations: [],
                recommendationMode: "none",
            });

            expect(embeddingService.encodeQuery)
                .not.toHaveBeenCalled();
        });

        it("ignores unavailable cart items as context", async () => {
            vi.mocked(cartService.getById)
                .mockResolvedValue(
                    createCart([
                        createCartItem(ANCHOR_ID, false),
                    ]),
                );

            const result = await recommendationService.recommend({
                orderFormId: CART_ID,
            });

            expect(result.recommendations).toEqual([]);
            expect(result.recommendationMode).toBe("none");
        });

        it("rejects an unknown PDP product", async () => {
            vi.mocked(
                recommendationRepository.findContextProducts,
            ).mockResolvedValue([]);

            await expect(
                recommendationService.recommend({
                    productId: ANCHOR_ID,
                }),
            ).rejects.toBeInstanceOf(RecommendationError);
        });
    });

    describe("Hybrid recommendations", () => {
        it("generates embeddings using product names", async () => {
            await recommendationService.recommend({
                productId: ANCHOR_ID,
            });

            expect(embeddingService.encodeQuery)
                .toHaveBeenCalledWith("Carne molida");
        });

        it("queries intent vectors using the configured model", async () => {
            const vector = Array<number>(384).fill(0.05);

            await recommendationService.recommend({
                productId: ANCHOR_ID,
            });

            expect(
                recommendationRepository.findIntentSimilarities,
            ).toHaveBeenCalledWith(
                vector,
                EMBEDDING_MODEL_ID,
            );
        });

        it("falls back to rules when the embedding model fails", async () => {
            vi.mocked(embeddingService.encodeQuery)
                .mockRejectedValue(
                    new Error("Model unavailable"),
                );

            const result = await recommendationService.recommend({
                productId: ANCHOR_ID,
            });

            expect(result.recommendationMode).toBe("rules");
            expect(result.recommendations).toHaveLength(1);

            expect(
                recommendationRepository.findIntentSimilarities,
            ).not.toHaveBeenCalled();
        });

        it("uses rules when no intent embeddings exist", async () => {
            vi.mocked(
                recommendationRepository.findIntentSimilarities,
            ).mockResolvedValue([]);

            const result = await recommendationService.recommend({
                productId: ANCHOR_ID,
            });

            expect(result.recommendationMode).toBe("rules");
            expect(result.recommendations).toHaveLength(1);
        });

        it("does not invoke the model without matching intents", async () => {
            vi.mocked(
                recommendationRepository.findMatchingIntents,
            ).mockResolvedValue([]);

            const result = await recommendationService.recommend({
                productId: ANCHOR_ID,
            });

            expect(result.recommendationMode).toBe("none");
            expect(result.recommendations).toEqual([]);

            expect(embeddingService.encodeQuery)
                .not.toHaveBeenCalled();
        });
    });

    describe("Commercial product validation", () => {
        it("generates an explanation using the matching context", async () => {
            const result = await recommendationService.recommend({
                productId: ANCHOR_ID,
            });

            expect(result.recommendations[0]?.intentKey)
                .toBe("pasta-bolognese");

            expect(result.recommendations[0]?.reasonLabel)
                .toContain("Carne molida");
        });

        it("excludes products already added to the cart", async () => {
            vi.mocked(cartService.getById)
                .mockResolvedValue(
                    createCart([
                        createCartItem(ANCHOR_ID),
                        createCartItem(COMPLEMENT_ID),
                    ]),
                );

            const result = await recommendationService.recommend({
                orderFormId: CART_ID,
            });

            expect(result.recommendations).toEqual([]);
            expect(result.recommendationMode).toBe("none");
        });

        it("removes unavailable complementary products", async () => {
            vi.mocked(
                productServiceModule.loadProductSummaries,
            ).mockResolvedValue([
                createProduct(COMPLEMENT_ID, false),
            ]);

            const result = await recommendationService.recommend({
                productId: ANCHOR_ID,
            });

            expect(result.recommendations).toEqual([]);
            expect(result.recommendationMode).toBe("none");
        });

        it("handles complementary products that no longer exist", async () => {
            vi.mocked(
                productServiceModule.loadProductSummaries,
            ).mockResolvedValue([]);

            const result = await recommendationService.recommend({
                productId: ANCHOR_ID,
            });

            expect(result.recommendations).toEqual([]);
            expect(result.recommendationMode).toBe("none");
        });

        it("preserves ranking order when loading commercial data", async () => {
            vi.mocked(
                recommendationRepository.findMatchingIntents,
            ).mockResolvedValue([
                {
                    ...intent,
                    products: [
                        ...intent.products,
                        {
                            productId: SECOND_ID,
                            role: "COMPLEMENT",
                            weight: 0.35,
                        },
                    ],
                },
            ]);

            vi.mocked(
                productServiceModule.loadProductSummaries,
            ).mockResolvedValue([
                createProduct(SECOND_ID),
                createProduct(COMPLEMENT_ID),
            ]);

            const result = await recommendationService.recommend({
                productId: ANCHOR_ID,
            });

            expect(
                result.recommendations.map(
                    (item) => item.product.id,
                ),
            ).toEqual([
                COMPLEMENT_ID,
                SECOND_ID,
            ]);
        });

        it("propagates unexpected repository failures", async () => {
            vi.mocked(
                recommendationRepository.findMatchingIntents,
            ).mockRejectedValue(
                new Error("Database unavailable"),
            );

            await expect(
                recommendationService.recommend({
                    productId: ANCHOR_ID,
                }),
            ).rejects.toThrow("Database unavailable");
        });
    });
});
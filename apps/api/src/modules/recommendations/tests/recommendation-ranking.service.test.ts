import { describe, expect, it } from "vitest";

import {
    rankRecommendationCandidates,
    RECOMMENDATION_LIMIT,
} from "../services/recommendation-ranking.service.js";

import type {
    MatchingIntent,
} from "../repositories/recommendation.repository.js";

type IntentRelation = MatchingIntent["products"][number];

// Construimos relaciones controladas para comprobar
// exclusivamente el comportamiento del algoritmo.

function anchor(
    productId: string,
    weight = 1,
): IntentRelation {
    return {
        productId,
        role: "ANCHOR",
        weight,
    };
}

function complement(
    productId: string,
    weight = 1,
): IntentRelation {
    return {
        productId,
        role: "COMPLEMENT",
        weight,
    };
}

function createIntent(
    key: string,
    products: IntentRelation[],
): MatchingIntent {
    return {
        id: key,
        key,
        name: key,
        description: `Description for ${key}`,
        products,
    };
}

describe("Recommendation ranking", () => {

    describe("Intent activation", () => {
        it("returns no recommendations without context", () => {
            const intent = createIntent("pasta", [
                anchor("meat"),
                complement("spaghetti"),
            ]);

            expect(
                rankRecommendationCandidates(
                    [intent],
                    [],
                    [],
                ),
            ).toEqual([]);
        });

        it("activates an intent with a strong anchor", () => {
            const intent = createIntent("pasta", [
                anchor("meat"),
                complement("spaghetti"),
            ]);

            const result = rankRecommendationCandidates(
                [intent],
                [],
                ["meat"],
            );

            expect(result).toHaveLength(1);
            expect(result[0]?.productId).toBe("spaghetti");
        });

        it("does not activate an intent with weak anchors only", () => {
            const intent = createIntent("pasta", [
                anchor("tomato", 0.35),
                complement("spaghetti"),
            ]);

            const result = rankRecommendationCandidates(
                [intent],
                [{ intentId: intent.id, similarity: 1 }],
                ["tomato"],
            );

            expect(result).toEqual([]);
        });

        it("does not activate unrelated semantic intents", () => {
            const intent = createIntent("tuna-salad", [
                anchor("human-tuna"),
                complement("lettuce"),
            ]);

            const result = rankRecommendationCandidates(
                [intent],
                [{ intentId: intent.id, similarity: 0.99 }],
                ["cat-food"],
            );

            expect(result).toEqual([]);
        });
    });

    describe("Recommendation scoring", () => {
        it("calculates the score using rules only", () => {
            const intent = createIntent("pasta", [
                anchor("meat"),
                complement("spaghetti"),
            ]);

            const result = rankRecommendationCandidates(
                [intent],
                [],
                ["meat"],
            );

            expect(result[0]?.score).toBeCloseTo(0.5);
        });

        it("increases relevance when multiple anchors match", () => {
            const intent = createIntent("pasta", [
                anchor("meat"),
                anchor("tomato", 0.35),
                complement("spaghetti"),
            ]);

            const single = rankRecommendationCandidates(
                [intent],
                [],
                ["meat"],
            );

            const combined = rankRecommendationCandidates(
                [intent],
                [],
                ["meat", "tomato"],
            );

            expect(combined[0]?.score ?? 0)
                .toBeGreaterThan(single[0]?.score ?? 0);
        });

        it("uses semantic similarity to improve ranking", () => {
            const first = createIntent("first", [
                anchor("context"),
                complement("product-a"),
            ]);

            const second = createIntent("second", [
                anchor("context"),
                complement("product-b"),
            ]);

            const result = rankRecommendationCandidates(
                [first, second],
                [
                    { intentId: first.id, similarity: 0.6 },
                    { intentId: second.id, similarity: 0.95 },
                ],
                ["context"],
            );

            expect(result[0]?.productId).toBe("product-b");
        });

        it("prioritizes stronger complementary relationships", () => {
            const intent = createIntent("pasta", [
                anchor("meat"),
                complement("spaghetti", 1),
                complement("sauce", 0.35),
            ]);

            const result = rankRecommendationCandidates(
                [intent],
                [],
                ["meat"],
            );

            expect(result.map((item) => item.productId))
                .toEqual(["spaghetti", "sauce"]);
        });

        it("ignores invalid semantic similarity values", () => {
            const intent = createIntent("pasta", [
                anchor("meat"),
                complement("spaghetti"),
            ]);

            const result = rankRecommendationCandidates(
                [intent],
                [{ intentId: intent.id, similarity: NaN }],
                ["meat"],
            );

            expect(result[0]?.score).toBeCloseTo(0.5);
        });

        it("keeps recommendation scores between zero and one", () => {
            const intent = createIntent("pasta", [
                anchor("meat"),
                anchor("tomato"),
                anchor("onion"),
                complement("spaghetti"),
            ]);

            const result = rankRecommendationCandidates(
                [intent],
                [{ intentId: intent.id, similarity: 1 }],
                ["meat", "tomato", "onion"],
            );

            expect(result).toHaveLength(1);
            expect(result[0]?.score).toBeGreaterThanOrEqual(0);
            expect(result[0]?.score).toBeLessThanOrEqual(1);
        });
    });

    describe("Product exclusion", () => {
        it("excludes products already present in the context", () => {
            const intent = createIntent("pasta", [
                anchor("meat"),
                complement("meat"),
                complement("spaghetti"),
            ]);

            const result = rankRecommendationCandidates(
                [intent],
                [],
                ["meat"],
            );

            expect(result.map((item) => item.productId))
                .toEqual(["spaghetti"]);
        });

        it("excludes explicitly excluded products", () => {
            const intent = createIntent("pasta", [
                anchor("meat"),
                complement("spaghetti"),
                complement("cheese"),
            ]);

            const result = rankRecommendationCandidates(
                [intent],
                [],
                ["meat"],
                ["spaghetti"],
            );

            expect(result.map((item) => item.productId))
                .toEqual(["cheese"]);
        });

        it("allows different product presentations", () => {
            const intent = createIntent("pasta", [
                anchor("tomato-1000g"),
                complement("tomato-500g"),
            ]);

            const result = rankRecommendationCandidates(
                [intent],
                [],
                ["tomato-1000g"],
            );

            expect(result[0]?.productId).toBe("tomato-500g");
        });

        it("keeps only the strongest recommendation for each product", () => {
            const first = createIntent("first", [
                anchor("context"),
                complement("product", 0.35),
            ]);

            const second = createIntent("second", [
                anchor("context"),
                complement("product"),
            ]);

            const result = rankRecommendationCandidates(
                [first, second],
                [],
                ["context"],
            );

            expect(result).toHaveLength(1);
            expect(result[0]?.intentKey).toBe("second");
        });
    });

    describe("Result ordering", () => {
        it("uses deterministic ordering for equal scores", () => {
            const intent = createIntent("pasta", [
                anchor("context"),
                complement("product-c"),
                complement("product-a"),
                complement("product-b"),
            ]);

            const result = rankRecommendationCandidates(
                [intent],
                [],
                ["context"],
            );

            expect(result.map((item) => item.productId))
                .toEqual([
                    "product-a",
                    "product-b",
                    "product-c",
                ]);
        });

        it("limits the number of recommendations", () => {
            const intent = createIntent("pasta", [
                anchor("context"),
                ...Array.from(
                    { length: 10 },
                    (_, index) => complement(`product-${index}`),
                ),
            ]);

            const result = rankRecommendationCandidates(
                [intent],
                [],
                ["context"],
            );

            expect(result).toHaveLength(RECOMMENDATION_LIMIT);
            expect(result).toHaveLength(5);
        });

        it("returns no results without complementary products", () => {
            const intent = createIntent("pasta", [
                anchor("meat"),
            ]);

            expect(
                rankRecommendationCandidates(
                    [intent],
                    [],
                    ["meat"],
                ),
            ).toEqual([]);
        });
    });
});
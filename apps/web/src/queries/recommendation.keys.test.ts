import {
    describe,
    expect,
    it,
} from "vitest";

import { recommendationKeys } from "./recommendation.keys";

import {
    recommendationProductId,
    recommendedProductId,
    recommendationCartId,
    otherRecommendationCartId,
} from "../test/fixtures/recommendation.fixture";

describe("Recommendation cache keys", () => {
    it("provides a shared recommendation namespace", () => {
        expect(recommendationKeys.all)
            .toEqual(["recommendations"]);
    });

    it("generates stable keys for identical contexts", () => {
        expect(
            recommendationKeys.context({
                productId: recommendationProductId,
                orderFormId: recommendationCartId,
            }),
        ).toEqual(
            recommendationKeys.context({
                orderFormId: recommendationCartId,
                productId: recommendationProductId,
            }),
        );
    });

    it("isolates different products", () => {
        expect(
            recommendationKeys.context({
                productId: recommendationProductId,
            }),
        ).not.toEqual(
            recommendationKeys.context({
                productId: recommendedProductId,
            }),
        );
    });

    it("isolates different order forms", () => {
        expect(
            recommendationKeys.context({
                orderFormId: recommendationCartId,
            }),
        ).not.toEqual(
            recommendationKeys.context({
                orderFormId: otherRecommendationCartId,
            }),
        );
    });

    it("isolates product, cart and combined contexts", () => {
        const product = recommendationKeys.context({
            productId: recommendationProductId,
        });

        const cart = recommendationKeys.context({
            orderFormId: recommendationCartId,
        });

        const combined = recommendationKeys.context({
            productId: recommendationProductId,
            orderFormId: recommendationCartId,
        });

        expect(product).not.toEqual(cart);
        expect(product).not.toEqual(combined);
        expect(cart).not.toEqual(combined);
    });

    it("uses the cart key as a prefix for every associated context", () => {
        const prefix = recommendationKeys.forCart(
            recommendationCartId,
        );

        const cart = recommendationKeys.context({
            orderFormId: recommendationCartId,
        });

        const combined = recommendationKeys.context({
            orderFormId: recommendationCartId,
            productId: recommendationProductId,
        });

        expect(cart.slice(0, prefix.length))
            .toEqual(prefix);

        expect(combined.slice(0, prefix.length))
            .toEqual(prefix);
    });
});

import { describe, expect, it } from "vitest";

import { cartKeys } from "./cart.keys";
import { catalogKeys } from "./catalog.keys";

import {
    orderFormId,
    otherOrderFormId,
} from "../test/fixtures/cart.fixture";

describe("Cart query keys", () => {
    it("generates stable keys for the same cart", () => {
        expect(cartKeys.detail(orderFormId)).toEqual(
            cartKeys.detail(orderFormId),
        );
    });

    it("isolates different order forms", () => {
        expect(cartKeys.detail(orderFormId)).not.toEqual(
            cartKeys.detail(otherOrderFormId),
        );
    });

    it("isolates cart data from catalog data", () => {
        expect(cartKeys.detail(orderFormId)).not.toEqual(
            catalogKeys.list(1),
        );
    });

    it("does not identify a missing cart as an existing cart", () => {
        expect(cartKeys.detail(null)).not.toEqual(
            cartKeys.detail(orderFormId),
        );
    });
});

import { describe, expect, it } from "vitest";

import { selectProductSku } from "../services/product-sku.service.js";

const skus = [
    { id: "sku-a", price: 1000, stock: 0 },
    { id: "sku-b", price: 2000, stock: 5 },
    { id: "sku-c", price: 3000, stock: 10 },
];

describe("Product SKU selection", () => {

    it("selects the first available SKU", () => {
        expect(selectProductSku(skus)?.id).toBe("sku-b");
    });

    it("selects the SKU matching active filters", () => {
        expect(
            selectProductSku(skus, ["sku-c"])?.id,
        ).toBe("sku-c");
    });

    it("does not select an unavailable filtered SKU", () => {
        expect(
            selectProductSku(skus, ["sku-a"]),
        ).toBeUndefined();
    });

    it("returns undefined when filtered SKUs do not match", () => {
        expect(
            selectProductSku(skus, ["unknown"]),
        ).toBeUndefined();
    });

    it("falls back to the first SKU when all are unavailable", () => {
        const unavailable = skus.map((sku) => ({
            ...sku,
            stock: 0,
        }));

        expect(
            selectProductSku(unavailable)?.id,
        ).toBe("sku-a");
    });

    it("returns undefined when there are no SKUs", () => {
        expect(selectProductSku([])).toBeUndefined();
    });

    it("preserves the fallback for an empty matched SKU list", () => {
        expect(
            selectProductSku(skus, [])?.id,
        ).toBe("sku-a");
    });
});

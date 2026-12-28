import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";

import {
    createProductDetail,
    createSku,
    createVariantProduct,
} from "../test/fixtures/product-detail.fixture";

import { useSkuSelection } from "./useSkuSelection";

afterEach(cleanup);

describe("SKU selection", () => {
    it("automatically selects a single available SKU", () => {
        const product = createProductDetail();

        const { result } = renderHook(
            () => useSkuSelection(product),
        );

        expect(result.current.mode).toBe("single");
        expect(result.current.selectedSku).toEqual(product.skus[0]);
        expect(result.current.canAddToCart).toBe(true);
    });

    it("handles a sold out single SKU", () => {
        const product = createProductDetail({
            skus: [createSku(1, { stock: 0 })],
        });

        const { result } = renderHook(
            () => useSkuSelection(product),
        );

        expect(result.current.canAddToCart).toBe(false);
        expect(result.current.selectedSku?.stock).toBe(0);
    });

    it("handles products without SKUs", () => {
        const { result } = renderHook(
            () => useSkuSelection(
                createProductDetail({ skus: [] }),
            ),
        );

        expect(result.current.selectedSku).toBeUndefined();
        expect(result.current.previewSku).toBeUndefined();
        expect(result.current.canAddToCart).toBe(false);
    });

    it("requires a complete variant selection", () => {
        const { result } = renderHook(
            () => useSkuSelection(createVariantProduct()),
        );

        expect(result.current.mode).toBe("attributes");
        expect(result.current.selectedSku).toBeUndefined();
        expect(result.current.canAddToCart).toBe(false);
    });

    it("sorts clothing sizes naturally", () => {
        const product = createProductDetail({
            skus: ["XL", "S", "L", "M"].map(
                (size, index) => createSku(index + 1, {
                    attributes: { size: [size] },
                }),
            ),
        });

        const { result } = renderHook(
            () => useSkuSelection(product),
        );

        expect(result.current.sizes.map((option) => option.value))
            .toEqual(["S", "M", "L", "XL"]);
    });

    it("automatically selects the only color", () => {
        const product = createProductDetail({
            skus: [
                createSku(1, {
                    attributes: {
                        color: ["#245395"],
                        size: ["M"],
                    },
                }),
                createSku(2, {
                    attributes: {
                        color: ["#245395"],
                        size: ["L"],
                    },
                }),
            ],
        });

        const { result } = renderHook(
            () => useSkuSelection(product),
        );

        expect(result.current.selectedColor).toBe("#245395");

        act(() => result.current.selectSize("L"));

        expect(result.current.selectedSku?.id)
            .toBe(product.skus[1]?.id);
    });

    it("disables nonexistent and sold out combinations", () => {
        const { result } = renderHook(
            () => useSkuSelection(createVariantProduct()),
        );

        act(() => result.current.selectColor("#245395"));

        expect(result.current.sizes).toEqual([
            { value: "S", available: true },
            { value: "M", available: false },
            { value: "L", available: false },
        ]);

        act(() => result.current.selectSize("M"));

        expect(result.current.selectedSku).toBeUndefined();
    });

    it("resolves the correct SKU and commercial information", () => {
        const { result } = renderHook(
            () => useSkuSelection(createVariantProduct()),
        );

        act(() => result.current.selectColor("#FF0000"));
        act(() => result.current.selectSize("M"));

        expect(result.current.selectedSku).toMatchObject({
            price: 9000,
            stock: 3,
            reference: "REF-3",
        });

        expect(result.current.previewSku)
            .toEqual(result.current.selectedSku);

        expect(result.current.canAddToCart).toBe(true);
    });

    it("updates the preview after selecting a color", () => {
        const { result } = renderHook(
            () => useSkuSelection(createVariantProduct()),
        );

        act(() => result.current.selectColor("#FF0000"));

        expect(result.current.previewSku?.price).toBe(9000);
        expect(result.current.selectedSku).toBeUndefined();
    });

    it("clears incompatible sizes when changing color", () => {
        const { result } = renderHook(
            () => useSkuSelection(createVariantProduct()),
        );

        act(() => result.current.selectColor("#245395"));
        act(() => result.current.selectSize("S"));
        act(() => result.current.selectColor("#FF0000"));

        expect(result.current.selectedSize).toBeUndefined();
        expect(result.current.selectedSku).toBeUndefined();
    });

    it("supports selecting the size first", () => {
        const { result } = renderHook(
            () => useSkuSelection(createVariantProduct()),
        );

        act(() => result.current.selectSize("M"));

        expect(result.current.selectedSku).toBeUndefined();

        act(() => result.current.selectColor("#FF0000"));

        expect(result.current.selectedSku?.price).toBe(9000);
    });

    it("ignores unknown colors and sizes", () => {
        const { result } = renderHook(
            () => useSkuSelection(createVariantProduct()),
        );

        act(() => result.current.selectColor("unknown"));
        act(() => result.current.selectSize("unknown"));

        expect(result.current.selectedColor).toBeUndefined();
        expect(result.current.selectedSize).toBeUndefined();
    });

    it("disables colors without stock", () => {
        const product = createProductDetail({
            skus: [
                createSku(1, {
                    stock: 0,
                    attributes: { color: ["#000000"] },
                }),
                createSku(2, {
                    attributes: { color: ["#FFFFFF"] },
                }),
            ],
        });

        const { result } = renderHook(
            () => useSkuSelection(product),
        );

        expect(result.current.colors).toContainEqual({
            value: "#000000",
            available: false,
        });
    });

    it("uses direct SKU selection for missing attributes", () => {
        const product = createProductDetail({
            skus: [createSku(1), createSku(2)],
        });

        const { result } = renderHook(
            () => useSkuSelection(product),
        );

        expect(result.current.mode).toBe("sku");

        act(() =>
            result.current.selectVariant(product.skus[1]!.id),
        );

        expect(result.current.selectedSku)
            .toEqual(product.skus[1]);
    });

    it("uses direct selection for duplicated combinations", () => {
        const product = createProductDetail({
            skus: [
                createSku(1, {
                    attributes: { size: ["M"] },
                }),
                createSku(2, {
                    attributes: { size: ["M"] },
                }),
            ],
        });

        const { result } = renderHook(
            () => useSkuSelection(product),
        );

        expect(result.current.mode).toBe("sku");
    });

    it("rejects sold out direct variants", () => {
        const product = createProductDetail({
            skus: [
                createSku(1, { stock: 0 }),
                createSku(2),
            ],
        });

        const { result } = renderHook(
            () => useSkuSelection(product),
        );

        act(() =>
            result.current.selectVariant(product.skus[0]!.id),
        );

        expect(result.current.selectedSku).toBeUndefined();
    });
});

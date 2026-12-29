import { describe, expect, it } from "vitest";

import { applyOptimisticQuantity } from "./cartOptimistic";

import {
    createCartItem,
    createOrderForm,
    orderFormId,
    skuId,
    otherSkuId,
} from "../test/fixtures/cart.fixture";

describe("Optimistic cart updates", () => {
    it("increments quantity and recalculates totals", () => {
        const previous = createOrderForm({
            items: [createCartItem()],
        });

        const next = applyOptimisticQuantity(
            previous,
            skuId,
            5,
        );

        expect(next.items[0].quantity).toBe(5);
        expect(next.items[0].lineTotal).toBe(25000);
        expect(next.totalQuantity).toBe(5);
        expect(next.value).toBe(25000);
    });

    it("decrements quantity and recalculates totals", () => {
        const previous = createOrderForm({
            items: [createCartItem({ quantity: 5 })],
        });

        const next = applyOptimisticQuantity(
            previous,
            skuId,
            2,
        );

        expect(next.totalQuantity).toBe(2);
        expect(next.value).toBe(10000);
    });

    it("removes an item when its quantity reaches zero", () => {
        const previous = createOrderForm({
            items: [createCartItem()],
        });

        const next = applyOptimisticQuantity(
            previous,
            skuId,
            0,
        );

        expect(next.items).toEqual([]);
        expect(next.totalQuantity).toBe(0);
        expect(next.value).toBe(0);
    });

    it("preserves the identifier when the cart becomes empty", () => {
        const previous = createOrderForm({
            items: [createCartItem()],
        });

        const next = applyOptimisticQuantity(
            previous,
            skuId,
            0,
        );

        expect(next.orderFormId).toBe(orderFormId);
    });

    it("adds a new item when commercial information is available", () => {
        const previous = createOrderForm();

        const next = applyOptimisticQuantity(
            previous,
            skuId,
            3,
            createCartItem(),
        );

        expect(next.items).toHaveLength(1);
        expect(next.items[0].quantity).toBe(3);
        expect(next.value).toBe(15000);
        expect(next.totalQuantity).toBe(3);
    });

    it("does not invent commercial information for unknown SKUs", () => {
        const previous = createOrderForm();

        const next = applyOptimisticQuantity(
            previous,
            skuId,
            1,
        );

        expect(next).toEqual(previous);
    });

    it("calculates totals across multiple SKUs", () => {
        const previous = createOrderForm({
            items: [
                createCartItem(),
                createCartItem({
                    skuId: otherSkuId,
                    quantity: 3,
                    price: 2000,
                }),
            ],
        });

        const next = applyOptimisticQuantity(
            previous,
            skuId,
            4,
        );

        expect(next.items).toHaveLength(2);
        expect(next.totalQuantity).toBe(7);
        expect(next.value).toBe(26000);
    });

    it("does not modify quantities belonging to another SKU", () => {
        const otherItem = createCartItem({
            skuId: otherSkuId,
            quantity: 3,
        });

        const previous = createOrderForm({
            items: [createCartItem(), otherItem],
        });

        const next = applyOptimisticQuantity(
            previous,
            skuId,
            0,
        );

        expect(next.items).toEqual([otherItem]);
    });

    it("does not optimistically exceed available inventory", () => {
        const previous = createOrderForm({
            items: [
                createCartItem({
                    quantity: 2,
                    stock: 5,
                }),
            ],
        });

        const next = applyOptimisticQuantity(
            previous,
            skuId,
            6,
        );

        expect(next).toEqual(previous);
    });

    it("allows removing unavailable items", () => {
        const previous = createOrderForm({
            items: [
                createCartItem({
                    available: false,
                    stock: 0,
                }),
            ],
        });

        const next = applyOptimisticQuantity(
            previous,
            skuId,
            0,
        );

        expect(next.items).toHaveLength(0);
        expect(next.value).toBe(0);
    });

    it("removes messages associated with deleted items", () => {
        const previous = createOrderForm({
            items: [createCartItem()],
            messages: [
                {
                    skuId,
                    code: "INSUFFICIENT_STOCK",
                    message: "Inventario insuficiente",
                },
                {
                    code: "GENERAL_MESSAGE",
                    message: "Mensaje general",
                },
            ],
        });

        const next = applyOptimisticQuantity(
            previous,
            skuId,
            0,
        );

        expect(next.messages).toEqual([
            {
                code: "GENERAL_MESSAGE",
                message: "Mensaje general",
            },
        ]);
    });

    it("does not mutate the previous cart snapshot", () => {
        const previous = createOrderForm({
            items: [createCartItem()],
        });

        const snapshot = structuredClone(previous);

        applyOptimisticQuantity(previous, skuId, 5);

        expect(previous).toEqual(snapshot);
    });
});

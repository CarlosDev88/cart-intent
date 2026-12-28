import { describe, expect, it } from "vitest";

import {
    orderFormSchema,
    orderFormParamsSchema,
    orderFormItemParamsSchema,
    updateOrderFormItemSchema,
} from "@cart-intent/shared";

const ORDER_FORM_ID =
    "11111111-1111-4111-8111-111111111111";

const SKU_ID =
    "22222222-2222-4222-8222-222222222222";

const emptyOrderForm = {
    orderFormId: ORDER_FORM_ID,
    items: [],
    value: 0,
    totalQuantity: 0,
    currency: "COP",
    messages: [],
    createdAt: "2026-12-28T15:00:00.000Z",
    updatedAt: "2026-12-28T15:00:00.000Z",
};

describe("Order form schemas", () => {

    describe("Order form identifiers", () => {

        it("accepts a valid order form UUID", () => {
            expect(
                orderFormParamsSchema.safeParse({
                    orderFormId: ORDER_FORM_ID,
                }).success,
            ).toBe(true);
        });

        it("rejects an invalid order form UUID", () => {
            expect(
                orderFormParamsSchema.safeParse({
                    orderFormId: "invalid",
                }).success,
            ).toBe(false);
        });

        it("accepts valid order form and SKU identifiers", () => {
            expect(
                orderFormItemParamsSchema.safeParse({
                    orderFormId: ORDER_FORM_ID,
                    skuId: SKU_ID,
                }).success,
            ).toBe(true);
        });

        it("rejects an invalid SKU identifier", () => {
            expect(
                orderFormItemParamsSchema.safeParse({
                    orderFormId: ORDER_FORM_ID,
                    skuId: "invalid",
                }).success,
            ).toBe(false);
        });
    });

    describe("Quantity validation", () => {

        it.each([0, 1, 10, 2147483647])(
            "accepts quantity %i",
            (quantity) => {
                expect(
                    updateOrderFormItemSchema.safeParse({
                        quantity,
                    }).success,
                ).toBe(true);
            },
        );

        it.each([
            -1,
            1.5,
            "3",
            null,
            2147483648,
            NaN,
            Infinity,
        ])(
            "rejects invalid quantity %j",
            (quantity) => {
                expect(
                    updateOrderFormItemSchema.safeParse({
                        quantity,
                    }).success,
                ).toBe(false);
            },
        );

        it("rejects a missing quantity", () => {
            expect(
                updateOrderFormItemSchema.safeParse({}).success,
            ).toBe(false);
        });

        it("returns the shared quantity error message", () => {
            const result =
                updateOrderFormItemSchema.safeParse({
                    quantity: -1,
                });

            expect(result.success).toBe(false);

            if (!result.success) {
                expect(result.error.issues[0]?.message)
                    .toBe(
                        "La cantidad debe ser un número entero entre 0 y 2147483647",
                    );
            }
        });
    });

    describe("Order form response", () => {

        it("accepts an empty order form", () => {
            expect(
                orderFormSchema.safeParse(
                    emptyOrderForm,
                ).success,
            ).toBe(true);
        });

        it("rejects a negative total value", () => {
            expect(
                orderFormSchema.safeParse({
                    ...emptyOrderForm,
                    value: -1000,
                }).success,
            ).toBe(false);
        });

        it("rejects an unsupported currency", () => {
            expect(
                orderFormSchema.safeParse({
                    ...emptyOrderForm,
                    currency: "USD",
                }).success,
            ).toBe(false);
        });

        it("rejects invalid timestamps", () => {
            expect(
                orderFormSchema.safeParse({
                    ...emptyOrderForm,
                    createdAt: "invalid-date",
                }).success,
            ).toBe(false);
        });

        it("rejects a negative total quantity", () => {
            expect(
                orderFormSchema.safeParse({
                    ...emptyOrderForm,
                    totalQuantity: -1,
                }).success,
            ).toBe(false);
        });
    });
});
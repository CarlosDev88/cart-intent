import {
    afterAll,
    afterEach,
    beforeAll,
    describe,
    expect,
    it,
} from "vitest";

import request from "supertest";

import { randomUUID } from "node:crypto";

import {
    orderFormSchema,
    type OrderForm,
} from "@cart-intent/shared";

import { app } from "../../../app.js";

import {
    prisma,
} from "../../../infrastructure/database/prisma.js";

interface TestSku {
    id: string;
    price: number;
    stock: number;
}

let firstSku: TestSku;
let secondSku: TestSku;

// Registramos únicamente los carritos creados
// por esta suite para eliminarlos al terminar cada test.

const createdOrderFormIds = new Set<string>();

async function createCart(): Promise<OrderForm> {
    const response = await request(app)
        .post("/api/cart")
        .expect(201);

    const orderForm =
        orderFormSchema.parse(response.body);

    createdOrderFormIds.add(orderForm.orderFormId);

    return orderForm;
}

async function getCart(
    orderFormId: string,
): Promise<OrderForm> {
    const response = await request(app)
        .get(`/api/cart/${orderFormId}`)
        .expect(200);

    return orderFormSchema.parse(response.body);
}

async function setQuantity(
    orderFormId: string,
    skuId: string,
    quantity: number,
): Promise<OrderForm> {
    const response = await request(app)
        .patch(
            `/api/cart/${orderFormId}/items/${skuId}`,
        )
        .send({ quantity })
        .expect(200);

    return orderFormSchema.parse(response.body);
}

describe("Cart PostgreSQL integration", () => {

    beforeAll(async () => {

        // Utilizamos SKUs disponibles del catálogo real
        // sin depender de nombres o UUID fijos.

        const skus = await prisma.sKU.findMany({
            where: {
                isActive: true,

                stock: {
                    gte: 3,
                    lt: 2147483647,
                },

                product: {
                    isActive: true,
                },
            },

            select: {
                id: true,
                price: true,
                stock: true,
            },

            orderBy: {
                id: "asc",
            },

            take: 2,
        });

        const first = skus[0];
        const second = skus[1];

        if (!first || !second) {
            throw new Error(
                "The catalog requires at least two available SKUs",
            );
        }

        firstSku = first;
        secondSku = second;
    });

    afterEach(async () => {

        if (createdOrderFormIds.size > 0) {
            await prisma.orderForm.deleteMany({
                where: {
                    id: {
                        in: [...createdOrderFormIds],
                    },
                },
            });

            createdOrderFormIds.clear();
        }
    });

    afterAll(async () => {
        await prisma.$disconnect();
    });

    describe("Order form persistence", () => {

        it("creates and persists an empty order form", async () => {

            const cart = await createCart();

            const record = await prisma.orderForm.findUnique({
                where: {
                    id: cart.orderFormId,
                },
            });

            expect(record).not.toBeNull();
            expect(cart.items).toEqual([]);
            expect(cart.value).toBe(0);
            expect(cart.totalQuantity).toBe(0);
        });

        it("generates different identifiers for different carts", async () => {

            const first = await createCart();
            const second = await createCart();

            expect(first.orderFormId)
                .not.toBe(second.orderFormId);
        });

        it("returns HTTP 404 for a nonexistent cart", async () => {

            await request(app)
                .get(`/api/cart/${randomUUID()}`)
                .expect(404);
        });
    });

    describe("Cart item persistence", () => {

        it("adds a SKU and persists its quantity", async () => {

            const cart = await createCart();

            const result = await setQuantity(
                cart.orderFormId,
                firstSku.id,
                2,
            );

            const record =
                await prisma.orderFormItem.findUnique({
                    where: {
                        orderFormId_skuId: {
                            orderFormId: cart.orderFormId,
                            skuId: firstSku.id,
                        },
                    },
                });

            expect(record?.quantity).toBe(2);

            expect(result.value)
                .toBe(firstSku.price * 2);

            expect(result.totalQuantity).toBe(2);
        });

        it("updates the same SKU without duplicating items", async () => {

            const cart = await createCart();

            await setQuantity(
                cart.orderFormId,
                firstSku.id,
                1,
            );

            const result = await setQuantity(
                cart.orderFormId,
                firstSku.id,
                3,
            );

            const count =
                await prisma.orderFormItem.count({
                    where: {
                        orderFormId: cart.orderFormId,
                        skuId: firstSku.id,
                    },
                });

            expect(count).toBe(1);
            expect(result.items).toHaveLength(1);
            expect(result.items[0]?.quantity).toBe(3);

            expect(result.value)
                .toBe(firstSku.price * 3);
        });

        it("calculates totals for multiple SKUs", async () => {

            const cart = await createCart();

            await setQuantity(
                cart.orderFormId,
                firstSku.id,
                2,
            );

            const result = await setQuantity(
                cart.orderFormId,
                secondSku.id,
                3,
            );

            expect(result.items).toHaveLength(2);
            expect(result.totalQuantity).toBe(5);

            expect(result.value).toBe(
                firstSku.price * 2 +
                secondSku.price * 3,
            );
        });

        it("retrieves the same persisted cart using its identifier", async () => {

            const cart = await createCart();

            const updated = await setQuantity(
                cart.orderFormId,
                firstSku.id,
                3,
            );

            const retrieved = await getCart(
                cart.orderFormId,
            );

            expect(retrieved).toEqual(updated);
        });

        it("removes an item when quantity is zero", async () => {

            const cart = await createCart();

            await setQuantity(
                cart.orderFormId,
                firstSku.id,
                2,
            );

            const result = await setQuantity(
                cart.orderFormId,
                firstSku.id,
                0,
            );

            const count =
                await prisma.orderFormItem.count({
                    where: {
                        orderFormId: cart.orderFormId,
                    },
                });

            expect(count).toBe(0);
            expect(result.items).toEqual([]);
            expect(result.value).toBe(0);
            expect(result.totalQuantity).toBe(0);

            expect(result.orderFormId)
                .toBe(cart.orderFormId);
        });

        it("allows removing an item that is already absent", async () => {

            const cart = await createCart();

            const result = await setQuantity(
                cart.orderFormId,
                firstSku.id,
                0,
            );

            expect(result.items).toEqual([]);
            expect(result.value).toBe(0);
        });
    });

    describe("Commercial validation", () => {

        it("rejects insufficient stock without modifying the cart", async () => {

            const cart = await createCart();

            const previous = await setQuantity(
                cart.orderFormId,
                firstSku.id,
                2,
            );

            const response = await request(app)
                .patch(
                    `/api/cart/${cart.orderFormId}/items/${firstSku.id}`,
                )
                .send({
                    quantity: firstSku.stock + 1,
                })
                .expect(409);

            expect(response.body.error.code)
                .toBe("INSUFFICIENT_STOCK");

            const current = await getCart(
                cart.orderFormId,
            );

            expect(current).toEqual(previous);
        });

        it("rejects a nonexistent SKU without modifying the cart", async () => {

            const cart = await createCart();

            await request(app)
                .patch(
                    `/api/cart/${cart.orderFormId}/items/${randomUUID()}`,
                )
                .send({ quantity: 1 })
                .expect(404);

            const current = await getCart(
                cart.orderFormId,
            );

            expect(current).toEqual(cart);
        });

        it("does not decrease inventory when adding products", async () => {

            const cart = await createCart();

            await setQuantity(
                cart.orderFormId,
                firstSku.id,
                3,
            );

            const sku = await prisma.sKU.findUnique({
                where: {
                    id: firstSku.id,
                },
                select: {
                    stock: true,
                },
            });

            expect(sku?.stock).toBe(firstSku.stock);
        });

        it("keeps items independent between different carts", async () => {

            const first = await createCart();
            const second = await createCart();

            await setQuantity(
                first.orderFormId,
                firstSku.id,
                3,
            );

            await setQuantity(
                second.orderFormId,
                firstSku.id,
                1,
            );

            const firstResult = await getCart(
                first.orderFormId,
            );

            const secondResult = await getCart(
                second.orderFormId,
            );

            expect(firstResult.totalQuantity).toBe(3);
            expect(secondResult.totalQuantity).toBe(1);
        });

        it("deletes related items when deleting an order form", async () => {

            const cart = await createCart();

            await setQuantity(
                cart.orderFormId,
                firstSku.id,
                1,
            );

            await prisma.orderForm.delete({
                where: {
                    id: cart.orderFormId,
                },
            });

            const count =
                await prisma.orderFormItem.count({
                    where: {
                        orderFormId: cart.orderFormId,
                    },
                });

            expect(count).toBe(0);
        });
    });
});
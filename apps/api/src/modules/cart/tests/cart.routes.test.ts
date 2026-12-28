import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import request from "supertest";

import {
    updateOrderFormItemSchema,
    type OrderForm,
} from "@cart-intent/shared";

import { app } from "../../../app.js";

import {
    cartService,
    CartError,
} from "../services/cart.service.js";

const ORDER_FORM_ID =
    "11111111-1111-4111-8111-111111111111";

const SKU_ID =
    "22222222-2222-4222-8222-222222222222";

const PRODUCT_ID =
    "33333333-3333-4333-8333-333333333333";

const CART_URL = `/api/cart/${ORDER_FORM_ID}`;

const ITEM_URL = `${CART_URL}/items/${SKU_ID}`;

const emptyOrderForm: OrderForm = {
    orderFormId: ORDER_FORM_ID,
    items: [],
    value: 0,
    totalQuantity: 0,
    currency: "COP",
    messages: [],
    createdAt: "2026-12-28T15:00:00.000Z",
    updatedAt: "2026-12-28T15:00:00.000Z",
};

const populatedOrderForm: OrderForm = {
    ...emptyOrderForm,

    items: [
        {
            skuId: SKU_ID,
            productId: PRODUCT_ID,
            name: "Camiseta",
            skuName: "Camiseta negra M",
            slug: "camiseta",
            thumbnail: null,
            attributes: {},
            quantity: 2,
            price: 25000,
            listPrice: 30000,
            lineTotal: 50000,
            stock: 10,
            available: true,
        },
    ],

    value: 50000,
    totalQuantity: 2,
};

describe("Cart API", () => {

    beforeEach(() => {
        vi.spyOn(cartService, "create")
            .mockResolvedValue(emptyOrderForm);

        vi.spyOn(cartService, "getById")
            .mockResolvedValue(populatedOrderForm);

        vi.spyOn(cartService, "setItemQuantity")
            .mockResolvedValue(populatedOrderForm);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe("POST /api/cart", () => {

        it("creates an empty order form with HTTP 201", async () => {
            const response = await request(app)
                .post("/api/cart")
                .expect(201);

            expect(response.body).toEqual(emptyOrderForm);

            expect(cartService.create)
                .toHaveBeenCalledOnce();
        });
    });

    describe("GET /api/cart/:orderFormId", () => {

        it("returns an existing order form", async () => {
            const response = await request(app)
                .get(CART_URL)
                .expect(200);

            expect(response.body)
                .toEqual(populatedOrderForm);

            expect(cartService.getById)
                .toHaveBeenCalledWith(ORDER_FORM_ID);
        });

        it("rejects an invalid UUID", async () => {
            const response = await request(app)
                .get("/api/cart/invalid")
                .expect(400);

            expect(response.body.error.code)
                .toBe("INVALID_ORDER_FORM_ID");

            expect(cartService.getById)
                .not.toHaveBeenCalled();
        });

        it("returns HTTP 404 for a nonexistent order form", async () => {
            vi.mocked(cartService.getById)
                .mockRejectedValue(
                    new CartError(
                        "ORDER_FORM_NOT_FOUND",
                        "El carrito no existe.",
                    ),
                );

            const response = await request(app)
                .get(CART_URL)
                .expect(404);

            expect(response.body.error.code)
                .toBe("ORDER_FORM_NOT_FOUND");
        });
    });

    describe("PATCH /api/cart/:orderFormId/items/:skuId", () => {

        it("updates a SKU quantity", async () => {
            const response = await request(app)
                .patch(ITEM_URL)
                .send({ quantity: 2 })
                .expect(200);

            expect(response.body)
                .toEqual(populatedOrderForm);

            expect(cartService.setItemQuantity)
                .toHaveBeenCalledWith(
                    ORDER_FORM_ID,
                    SKU_ID,
                    2,
                );
        });

        it("accepts zero to remove a SKU", async () => {
            vi.mocked(cartService.setItemQuantity)
                .mockResolvedValue(emptyOrderForm);

            const response = await request(app)
                .patch(ITEM_URL)
                .send({ quantity: 0 })
                .expect(200);

            expect(response.body.items).toEqual([]);

            expect(cartService.setItemQuantity)
                .toHaveBeenCalledWith(
                    ORDER_FORM_ID,
                    SKU_ID,
                    0,
                );
        });

        it("rejects an invalid SKU UUID", async () => {
            await request(app)
                .patch(`${CART_URL}/items/invalid`)
                .send({ quantity: 1 })
                .expect(400);

            expect(cartService.setItemQuantity)
                .not.toHaveBeenCalled();
        });

        it("rejects an invalid order form UUID", async () => {
            await request(app)
                .patch(`/api/cart/invalid/items/${SKU_ID}`)
                .send({ quantity: 1 })
                .expect(400);

            expect(cartService.setItemQuantity)
                .not.toHaveBeenCalled();
        });

        it.each([
            -1,
            1.5,
            "2",
            null,
            2147483648,
        ])(
            "rejects invalid quantity %j",
            async (quantity) => {
                const response = await request(app)
                    .patch(ITEM_URL)
                    .send({ quantity })
                    .expect(400);

                expect(response.body.error.code)
                    .toBe("INVALID_QUANTITY");

                expect(cartService.setItemQuantity)
                    .not.toHaveBeenCalled();
            },
        );

        it("rejects a missing quantity", async () => {
            await request(app)
                .patch(ITEM_URL)
                .send({})
                .expect(400);

            expect(cartService.setItemQuantity)
                .not.toHaveBeenCalled();
        });

        // Demostramos que la API devuelve exactamente
        // el mensaje definido en el esquema compartido.

        it("returns the same validation error as the shared schema", async () => {

            const body = { quantity: -1 };

            const validation =
                updateOrderFormItemSchema.safeParse(body);

            expect(validation.success).toBe(false);

            if (validation.success) {
                throw new Error(
                    "Expected invalid quantity",
                );
            }

            const response = await request(app)
                .patch(ITEM_URL)
                .send(body)
                .expect(400);

            expect(response.body.error.message)
                .toBe(validation.error.issues[0]?.message);
        });

        it.each([
            {
                code: "ORDER_FORM_NOT_FOUND",
                status: 404,
            },
            {
                code: "SKU_NOT_FOUND",
                status: 404,
            },
            {
                code: "SKU_UNAVAILABLE",
                status: 409,
            },
            {
                code: "INSUFFICIENT_STOCK",
                status: 409,
            },
        ] as const)(
            "returns HTTP $status for $code",
            async ({ code, status }) => {

                vi.mocked(cartService.setItemQuantity)
                    .mockRejectedValue(
                        new CartError(code, "Cart error"),
                    );

                const response = await request(app)
                    .patch(ITEM_URL)
                    .send({ quantity: 1 })
                    .expect(status);

                expect(response.body.error.code)
                    .toBe(code);
            },
        );

        it("returns HTTP 500 for unexpected errors", async () => {

            vi.mocked(cartService.setItemQuantity)
                .mockRejectedValue(
                    new Error("Database unavailable"),
                );

            await request(app)
                .patch(ITEM_URL)
                .send({ quantity: 1 })
                .expect(500);
        });
    });
});
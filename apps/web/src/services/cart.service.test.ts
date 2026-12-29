import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import { cartService } from "./cart.service";
import { ApiError } from "./api-client";

import {
    createCartItem,
    createOrderForm,
    orderFormId,
    skuId,
} from "../test/fixtures/cart.fixture";

function mockResponse(
    payload: unknown,
    status = 200,
) {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify(payload), {
            status,
            headers: {
                "Content-Type": "application/json",
            },
        }),
    );

    vi.stubGlobal("fetch", fetchMock);

    return fetchMock;
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("Cart service", () => {
    it("creates a new empty order form", async () => {
        const expected = createOrderForm();
        const fetchMock = mockResponse(expected, 201);

        const result = await cartService.create();

        expect(result).toEqual(expected);

        expect(fetchMock).toHaveBeenCalledWith(
            "/api/cart",
            expect.objectContaining({
                method: "POST",
            }),
        );
    });

    it("retrieves an existing order form by identifier", async () => {
        const expected = createOrderForm({
            items: [createCartItem()],
        });

        const fetchMock = mockResponse(expected);

        expect(
            await cartService.getById(orderFormId),
        ).toEqual(expected);

        expect(fetchMock).toHaveBeenCalledWith(
            `/api/cart/${orderFormId}`,
            expect.objectContaining({
                method: "GET",
            }),
        );
    });

    it("forwards the abort signal", async () => {
        const fetchMock = mockResponse(createOrderForm());
        const controller = new AbortController();

        await cartService.getById(
            orderFormId,
            controller.signal,
        );

        expect(fetchMock).toHaveBeenCalledWith(
            `/api/cart/${orderFormId}`,
            expect.objectContaining({
                signal: controller.signal,
            }),
        );
    });

    it("sends the absolute item quantity", async () => {
        const expected = createOrderForm({
            items: [createCartItem({ quantity: 4 })],
        });

        const fetchMock = mockResponse(expected);

        const result = await cartService.setItemQuantity(
            orderFormId,
            skuId,
            4,
        );

        expect(result).toEqual(expected);

        expect(fetchMock).toHaveBeenCalledWith(
            `/api/cart/${orderFormId}/items/${skuId}`,
            expect.objectContaining({
                method: "PATCH",
                body: JSON.stringify({ quantity: 4 }),
            }),
        );
    });

    it("sends zero to remove a SKU", async () => {
        const fetchMock = mockResponse(createOrderForm());

        const result = await cartService.setItemQuantity(
            orderFormId,
            skuId,
            0,
        );

        expect(result.items).toEqual([]);

        expect(fetchMock).toHaveBeenCalledWith(
            `/api/cart/${orderFormId}/items/${skuId}`,
            expect.objectContaining({
                body: JSON.stringify({ quantity: 0 }),
            }),
        );
    });

    it.each([-1, 1.5, 2147483648])(
        "rejects an invalid quantity: %s",
        async (quantity) => {
            const fetchMock = mockResponse(createOrderForm());

            await expect(async () =>
                cartService.setItemQuantity(
                    orderFormId,
                    skuId,
                    quantity,
                ),
            ).rejects.toThrow();

            expect(fetchMock).not.toHaveBeenCalled();
        },
    );

    it("rejects invalid API response payloads", async () => {
        mockResponse({ orderFormId });

        await expect(
            cartService.getById(orderFormId),
        ).rejects.toThrow();
    });

    it("preserves the not found error", async () => {
        mockResponse({
            error: {
                code: "ORDER_FORM_NOT_FOUND",
                message: "El carrito no existe.",
            },
        }, 404);

        await expect(
            cartService.getById(orderFormId),
        ).rejects.toMatchObject({
            status: 404,
            code: "ORDER_FORM_NOT_FOUND",
        });
    });

    it("preserves the insufficient stock error", async () => {
        mockResponse({
            error: {
                code: "INSUFFICIENT_STOCK",
                message: "Inventario insuficiente.",
            },
        }, 409);

        await expect(
            cartService.setItemQuantity(
                orderFormId,
                skuId,
                20,
            ),
        ).rejects.toBeInstanceOf(ApiError);
    });
});

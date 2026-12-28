import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    cartRepository,
    type OrderFormRecord,
} from "../repositories/cart.repository.js";

import {
    cartService,
    toOrderForm,
} from "../services/cart.service.js";

vi.mock("../repositories/cart.repository.js", () => ({
    cartRepository: {
        create: vi.fn(),
        findById: vi.fn(),
        findSkuById: vi.fn(),
        setItemQuantity: vi.fn(),
    },
}));

const ORDER_FORM_ID =
    "11111111-1111-4111-8111-111111111111";

const SKU_ID =
    "22222222-2222-4222-8222-222222222222";

const PRODUCT_ID =
    "33333333-3333-4333-8333-333333333333";

const SECOND_SKU_ID =
    "44444444-4444-4444-8444-444444444444";

type SkuRecord = OrderFormRecord["items"][number]["sku"];

type ItemRecord = OrderFormRecord["items"][number];

// Construimos datos controlados para comprobar
// las reglas del servicio sin depender del catálogo real.

function createSku(
    overrides: Partial<SkuRecord> = {},
): SkuRecord {
    return {
        id: SKU_ID,
        name: "Camiseta negra M",
        price: 25000,
        listPrice: 30000,
        stock: 10,
        images: [],
        attributes: {
            color: ["#000000"],
            size: ["M"],
        },
        isActive: true,

        product: {
            id: PRODUCT_ID,
            name: "Camiseta negra",
            slug: "camiseta-negra",
            isActive: true,
        },

        ...overrides,
    };
}

function createItem(
    quantity: number,
    sku = createSku(),
): ItemRecord {
    return {
        id: sku.id,
        orderFormId: ORDER_FORM_ID,
        skuId: sku.id,
        quantity,
        sku,
    };
}

function createOrderForm(
    items: ItemRecord[] = [],
): OrderFormRecord {
    return {
        id: ORDER_FORM_ID,
        createdAt: new Date("2026-12-28T15:00:00.000Z"),
        updatedAt: new Date("2026-12-28T15:00:00.000Z"),
        items,
    };
}

describe("Cart service", () => {

    beforeEach(() => {
        vi.resetAllMocks();
    });

    describe("Order form transformation", () => {

        it("transforms an empty order form", () => {
            const result = toOrderForm(
                createOrderForm(),
            );

            expect(result).toMatchObject({
                orderFormId: ORDER_FORM_ID,
                items: [],
                value: 0,
                totalQuantity: 0,
                currency: "COP",
                messages: [],
            });
        });

        it("calculates the total value of an item", () => {
            const result = toOrderForm(
                createOrderForm([createItem(3)]),
            );

            expect(result.items[0]?.lineTotal).toBe(75000);
            expect(result.value).toBe(75000);
            expect(result.totalQuantity).toBe(3);
        });

        it("calculates totals across multiple SKUs", () => {
            const result = toOrderForm(
                createOrderForm([
                    createItem(2),
                    createItem(
                        3,
                        createSku({
                            id: SECOND_SKU_ID,
                            price: 10000,
                        }),
                    ),
                ]),
            );

            expect(result.items).toHaveLength(2);
            expect(result.value).toBe(80000);
            expect(result.totalQuantity).toBe(5);
        });

        it("includes current commercial information", () => {
            const result = toOrderForm(
                createOrderForm([createItem(1)]),
            );

            expect(result.items[0]).toMatchObject({
                skuId: SKU_ID,
                productId: PRODUCT_ID,
                name: "Camiseta negra",
                skuName: "Camiseta negra M",
                price: 25000,
                listPrice: 30000,
                stock: 10,
                available: true,
                attributes: {
                    color: ["#000000"],
                    size: ["M"],
                },
            });
        });

        it("marks an out-of-stock SKU as unavailable", () => {
            const result = toOrderForm(
                createOrderForm([
                    createItem(1, createSku({ stock: 0 })),
                ]),
            );

            expect(result.items[0]?.available).toBe(false);

            expect(result.messages).toContainEqual({
                code: "INSUFFICIENT_STOCK",
                message:
                    "El inventario disponible es insuficiente.",
                skuId: SKU_ID,
            });
        });

        it("reports stock below the requested quantity", () => {
            const result = toOrderForm(
                createOrderForm([
                    createItem(5, createSku({ stock: 2 })),
                ]),
            );

            expect(result.items[0]?.available).toBe(false);
            expect(result.items[0]?.stock).toBe(2);
            expect(result.messages[0]?.code)
                .toBe("INSUFFICIENT_STOCK");
        });

        it("reports an inactive SKU", () => {
            const result = toOrderForm(
                createOrderForm([
                    createItem(
                        1,
                        createSku({ isActive: false }),
                    ),
                ]),
            );

            expect(result.items[0]?.available).toBe(false);
            expect(result.messages[0]?.code)
                .toBe("SKU_UNAVAILABLE");
        });

        it("reports an inactive product", () => {
            const sku = createSku();

            const result = toOrderForm(
                createOrderForm([
                    createItem(1, {
                        ...sku,
                        product: {
                            ...sku.product,
                            isActive: false,
                        },
                    }),
                ]),
            );

            expect(result.items[0]?.available).toBe(false);
            expect(result.messages[0]?.code)
                .toBe("SKU_UNAVAILABLE");
        });

        it("preserves unavailable items in the cart", () => {
            const result = toOrderForm(
                createOrderForm([
                    createItem(2, createSku({ stock: 0 })),
                ]),
            );

            expect(result.items).toHaveLength(1);
            expect(result.totalQuantity).toBe(2);
            expect(result.value).toBe(50000);
        });
    });

    describe("Create and retrieve order forms", () => {

        it("creates an empty order form", async () => {
            vi.mocked(cartRepository.create)
                .mockResolvedValue(createOrderForm());

            const result = await cartService.create();

            expect(cartRepository.create)
                .toHaveBeenCalledOnce();

            expect(result.orderFormId).toBe(ORDER_FORM_ID);
            expect(result.items).toEqual([]);
        });

        it("retrieves an existing order form", async () => {
            vi.mocked(cartRepository.findById)
                .mockResolvedValue(
                    createOrderForm([createItem(2)]),
                );

            const result = await cartService.getById(
                ORDER_FORM_ID,
            );

            expect(cartRepository.findById)
                .toHaveBeenCalledWith(ORDER_FORM_ID);

            expect(result.totalQuantity).toBe(2);
        });

        it("rejects a nonexistent order form", async () => {
            vi.mocked(cartRepository.findById)
                .mockResolvedValue(null);

            await expect(
                cartService.getById(ORDER_FORM_ID),
            ).rejects.toMatchObject({
                code: "ORDER_FORM_NOT_FOUND",
            });
        });
    });

    describe("Item quantity mutations", () => {

        beforeEach(() => {
            vi.mocked(cartRepository.findById)
                .mockResolvedValue(createOrderForm());

            vi.mocked(cartRepository.findSkuById)
                .mockResolvedValue(createSku());
        });

        it("adds an available SKU", async () => {
            vi.mocked(cartRepository.setItemQuantity)
                .mockResolvedValue(
                    createOrderForm([createItem(1)]),
                );

            const result = await cartService.setItemQuantity(
                ORDER_FORM_ID,
                SKU_ID,
                1,
            );

            expect(cartRepository.setItemQuantity)
                .toHaveBeenCalledWith(
                    ORDER_FORM_ID,
                    SKU_ID,
                    1,
                );

            expect(result.totalQuantity).toBe(1);
        });

        it("accepts a quantity equal to the available stock", async () => {
            vi.mocked(cartRepository.setItemQuantity)
                .mockResolvedValue(
                    createOrderForm([createItem(10)]),
                );

            const result = await cartService.setItemQuantity(
                ORDER_FORM_ID,
                SKU_ID,
                10,
            );

            expect(result.totalQuantity).toBe(10);
            expect(result.items[0]?.available).toBe(true);
        });

        it("rejects quantities above available stock", async () => {
            await expect(
                cartService.setItemQuantity(
                    ORDER_FORM_ID,
                    SKU_ID,
                    11,
                ),
            ).rejects.toMatchObject({
                code: "INSUFFICIENT_STOCK",
            });

            expect(cartRepository.setItemQuantity)
                .not.toHaveBeenCalled();
        });

        it("rejects a nonexistent SKU", async () => {
            vi.mocked(cartRepository.findSkuById)
                .mockResolvedValue(null);

            await expect(
                cartService.setItemQuantity(
                    ORDER_FORM_ID,
                    SKU_ID,
                    1,
                ),
            ).rejects.toMatchObject({
                code: "SKU_NOT_FOUND",
            });

            expect(cartRepository.setItemQuantity)
                .not.toHaveBeenCalled();
        });

        it("rejects an inactive SKU", async () => {
            vi.mocked(cartRepository.findSkuById)
                .mockResolvedValue(
                    createSku({ isActive: false }),
                );

            await expect(
                cartService.setItemQuantity(
                    ORDER_FORM_ID,
                    SKU_ID,
                    1,
                ),
            ).rejects.toMatchObject({
                code: "SKU_UNAVAILABLE",
            });

            expect(cartRepository.setItemQuantity)
                .not.toHaveBeenCalled();
        });

        it("rejects mutations on nonexistent carts", async () => {
            vi.mocked(cartRepository.findById)
                .mockResolvedValue(null);

            await expect(
                cartService.setItemQuantity(
                    ORDER_FORM_ID,
                    SKU_ID,
                    1,
                ),
            ).rejects.toMatchObject({
                code: "ORDER_FORM_NOT_FOUND",
            });

            expect(cartRepository.setItemQuantity)
                .not.toHaveBeenCalled();
        });

        it("removes a SKU without checking its availability", async () => {
            vi.mocked(cartRepository.setItemQuantity)
                .mockResolvedValue(createOrderForm());

            const result = await cartService.setItemQuantity(
                ORDER_FORM_ID,
                SKU_ID,
                0,
            );

            expect(cartRepository.findSkuById)
                .not.toHaveBeenCalled();

            expect(cartRepository.setItemQuantity)
                .toHaveBeenCalledWith(
                    ORDER_FORM_ID,
                    SKU_ID,
                    0,
                );

            expect(result.items).toEqual([]);
        });

        it("propagates unexpected repository failures", async () => {
            vi.mocked(cartRepository.setItemQuantity)
                .mockRejectedValue(
                    new Error("Database unavailable"),
                );

            await expect(
                cartService.setItemQuantity(
                    ORDER_FORM_ID,
                    SKU_ID,
                    1,
                ),
            ).rejects.toThrow("Database unavailable");
        });
    });
});
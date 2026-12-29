import type {
    OrderForm,
    OrderFormItem,
} from "@cart-intent/shared";

export const orderFormId =
    "11111111-1111-4111-8111-111111111111";

export const otherOrderFormId =
    "22222222-2222-4222-8222-222222222222";

export const skuId =
    "33333333-3333-4333-8333-333333333333";

export const otherSkuId =
    "44444444-4444-4444-8444-444444444444";

export const productId =
    "55555555-5555-4555-8555-555555555555";

export function createCartItem(
    overrides: Partial<OrderFormItem> = {},
): OrderFormItem {
    const item: OrderFormItem = {
        skuId,
        productId,
        name: "Arroz Diana",
        skuName: "Presentación 1000 g",
        slug: "arroz-diana",
        thumbnail: {
            url: "https://example.test/arroz.jpg",
            alt: "Arroz Diana",
        },
        attributes: {},
        quantity: 2,
        price: 5000,
        listPrice: 6000,
        lineTotal: 10000,
        stock: 10,
        available: true,
        ...overrides,
    };

    return {
        ...item,
        lineTotal: item.price * item.quantity,
    };
}

export function createOrderForm(
    overrides: Partial<OrderForm> = {},
): OrderForm {
    const items = overrides.items ?? [];

    return {
        orderFormId,
        items,
        value: items.reduce(
            (total, item) => total + item.lineTotal,
            0,
        ),
        totalQuantity: items.reduce(
            (total, item) => total + item.quantity,
            0,
        ),
        currency: "COP",
        messages: [],
        createdAt: "2026-12-28T12:00:00.000Z",
        updatedAt: "2026-12-28T12:00:00.000Z",
        ...overrides,
    };
}

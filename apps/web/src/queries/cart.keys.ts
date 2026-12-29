// Identifica las consultas relacionadas con el carrito.
//
// Cada OrderForm tiene su propia entrada independiente
// para evitar mezclar información de diferentes carritos.

export const cartKeys = {
    all: ["cart"] as const,

    detail: (orderFormId: string | null) => [
        "cart",
        "order-form",
        orderFormId,
    ] as const,
};
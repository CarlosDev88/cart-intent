import {
    updateOrderFormItemSchema,
    type OrderForm,
    type OrderFormItem,
} from "@cart-intent/shared";

// Información comercial conocida de un SKU nuevo.
// La cantidad y el subtotal se calculan en esta utilidad.

export type CartItemSeed = Omit<
    OrderFormItem,
    "quantity" | "lineTotal"
>;

// Calcula un nuevo estado del carrito sin modificar
// el objeto original.
//
// El estado anterior se conserva para permitir rollback
// cuando el servidor rechaza una mutación.

export function applyOptimisticQuantity(
    orderForm: OrderForm,
    skuId: string,
    quantity: number,
    newItem?: CartItemSeed,
): OrderForm {
    updateOrderFormItemSchema.parse({ quantity });

    const existingItem = orderForm.items.find(
        (item) => item.skuId === skuId,
    );

    let items: OrderFormItem[];
    let messages = orderForm.messages;

    // Una cantidad de cero elimina completamente el SKU
    // y sus mensajes asociados.

    if (quantity === 0) {
        items = orderForm.items.filter(
            (item) => item.skuId !== skuId,
        );

        messages = messages.filter(
            (message) => message.skuId !== skuId,
        );
    } else {
        const source = existingItem ?? newItem;

        // No inventamos datos comerciales ni inventario
        // cuando todavía no conocemos el SKU.

        if (!source || source.skuId !== skuId) {
            return orderForm;
        }

        const unavailable = messages.some(
            (message) =>
                message.skuId === skuId &&
                message.code === "SKU_UNAVAILABLE",
        );

        const insufficientStock = messages.some(
            (message) =>
                message.skuId === skuId &&
                message.code === "INSUFFICIENT_STOCK",
        );

        // Impedimos representar optimistamente cantidades
        // incompatibles con el inventario conocido.

        if (
            unavailable ||
            quantity > source.stock ||
            (!source.available && !insufficientStock)
        ) {
            return orderForm;
        }

        const updatedItem: OrderFormItem = {
            ...source,

            quantity,
            lineTotal: source.price * quantity,
            available: true,
        };

        if (existingItem) {
            items = orderForm.items.map((item) =>
                item.skuId === skuId
                    ? updatedItem
                    : item,
            );
        } else {
            items = [
                ...orderForm.items,
                updatedItem,
            ];
        }

        // Al reducir a una cantidad válida, retiramos
        // el aviso anterior de inventario insuficiente.

        messages = messages.filter(
            (message) =>
                !(
                    message.skuId === skuId &&
                    message.code === "INSUFFICIENT_STOCK"
                ),
        );
    }

    // Recalculamos los totales a partir de las líneas
    // resultantes, sin mantener contadores independientes.

    const value = items.reduce(
        (total, item) => total + item.lineTotal,
        0,
    );

    const totalQuantity = items.reduce(
        (total, item) => total + item.quantity,
        0,
    );

    return {
        ...orderForm,

        items,
        messages,
        value,
        totalQuantity,
    };
}
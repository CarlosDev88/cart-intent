import {
    catalogImageSchema,
    catalogAttributesSchema,
    orderFormSchema,
    type OrderForm,
    type OrderFormItem,
    type OrderFormMessage,
} from "@cart-intent/shared";

import {
    cartRepository,
    type OrderFormRecord,
} from "../repositories/cart.repository.js";

// Definimos los errores de negocio del carrito
// sin depender del protocolo HTTP.

type CartErrorCode =
    | "ORDER_FORM_NOT_FOUND"
    | "SKU_NOT_FOUND"
    | "SKU_UNAVAILABLE"
    | "INSUFFICIENT_STOCK";

export class CartError extends Error {
    constructor(
        public readonly code: CartErrorCode,
        message: string,
    ) {
        super(message);
        this.name = "CartError";
    }
}

// Transforma los datos recuperados desde la base
// de datos en el contrato compartido con el frontend.
// Calcula los totales utilizando los precios actuales.

export function toOrderForm(
    orderForm: OrderFormRecord,
): OrderForm {

    const messages: OrderFormMessage[] = [];

    const items: OrderFormItem[] = orderForm.items.map(
        (item) => {
            const { sku } = item;

            const available =
                sku.isActive &&
                sku.product.isActive &&
                sku.stock >= item.quantity;

            const images = catalogImageSchema.array().parse(
                sku.images,
            );

            // Informamos si un producto dejó de estar
            // disponible después de agregarse al carrito.

            if (!sku.isActive || !sku.product.isActive) {
                messages.push({
                    code: "SKU_UNAVAILABLE",
                    message: "El producto ya no está disponible.",
                    skuId: sku.id,
                });
            } else if (sku.stock < item.quantity) {
                messages.push({
                    code: "INSUFFICIENT_STOCK",
                    message: "El inventario disponible es insuficiente.",
                    skuId: sku.id,
                });
            }

            return {
                skuId: sku.id,
                productId: sku.product.id,
                name: sku.product.name,
                skuName: sku.name,
                slug: sku.product.slug,

                thumbnail: images[0] ?? null,

                attributes: catalogAttributesSchema.parse(
                    sku.attributes,
                ),

                quantity: item.quantity,
                price: sku.price,
                listPrice: sku.listPrice,

                lineTotal: sku.price * item.quantity,

                stock: sku.stock,
                available,
            };
        },
    );

    return orderFormSchema.parse({
        orderFormId: orderForm.id,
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
        messages,

        createdAt: orderForm.createdAt.toISOString(),
        updatedAt: orderForm.updatedAt.toISOString(),
    });
}

export const cartService = {

    // Crea un carrito vacío.

    async create(): Promise<OrderForm> {
        const orderForm = await cartRepository.create();

        return toOrderForm(orderForm);
    },

    // Recupera un carrito existente mediante su UUID.

    async getById(orderFormId: string): Promise<OrderForm> {
        const orderForm =
            await cartRepository.findById(orderFormId);

        if (!orderForm) {
            throw new CartError(
                "ORDER_FORM_NOT_FOUND",
                "El carrito no existe.",
            );
        }

        return toOrderForm(orderForm);
    },

    // Valida el carrito, la disponibilidad del SKU
    // y el inventario antes de modificar la cantidad.

    async setItemQuantity(
        orderFormId: string,
        skuId: string,
        quantity: number,
    ): Promise<OrderForm> {

        const orderForm =
            await cartRepository.findById(orderFormId);

        if (!orderForm) {
            throw new CartError(
                "ORDER_FORM_NOT_FOUND",
                "El carrito no existe.",
            );
        }

        // Si la cantidad es cero, permitimos eliminar
        // incluso productos agotados o desactivados.

        if (quantity > 0) {
            const sku =
                await cartRepository.findSkuById(skuId);

            if (!sku) {
                throw new CartError(
                    "SKU_NOT_FOUND",
                    "El SKU no existe.",
                );
            }

            if (!sku.isActive || !sku.product.isActive) {
                throw new CartError(
                    "SKU_UNAVAILABLE",
                    "El producto no está disponible.",
                );
            }

            if (quantity > sku.stock) {
                throw new CartError(
                    "INSUFFICIENT_STOCK",
                    "El inventario disponible es insuficiente.",
                );
            }
        }

        const updatedOrderForm =
            await cartRepository.setItemQuantity(
                orderFormId,
                skuId,
                quantity,
            );

        return toOrderForm(updatedOrderForm);
    },
};
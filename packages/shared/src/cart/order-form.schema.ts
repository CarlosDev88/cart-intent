import { z } from "zod";

import {
    catalogImageSchema,
    catalogAttributesSchema,
} from "../catalog/sku.schema.js";

// Valida el identificador del carrito.

export const orderFormParamsSchema = z.object({
    orderFormId: z.uuid(),
});

// Valida los identificadores necesarios para modificar
// un SKU dentro del carrito.

export const orderFormItemParamsSchema =
    orderFormParamsSchema.extend({
        skuId: z.uuid(),
    });

// Validación compartida entre el frontend y la API.
// Una cantidad de cero significa eliminar el SKU.

const quantityError =
    "La cantidad debe ser un número entero entre 0 y 2147483647";

export const updateOrderFormItemSchema = z.object({
    quantity: z.number({ error: quantityError })
        .int(quantityError)
        .min(0, quantityError)
        .max(2147483647, quantityError),
});

// Representa la información comercial de un SKU
// agregado al carrito.

export const orderFormItemSchema = z.object({
    skuId: z.uuid(),
    productId: z.uuid(),
    name: z.string(),
    skuName: z.string(),
    slug: z.string(),

    thumbnail: catalogImageSchema.nullable(),
    attributes: catalogAttributesSchema,

    quantity: z.number().int().positive(),
    price: z.number().int().nonnegative(),
    listPrice: z.number().int().nonnegative().nullable(),
    lineTotal: z.number().int().nonnegative(),

    stock: z.number().int().nonnegative(),
    available: z.boolean(),
});

// Mensajes relacionados con la disponibilidad
// y el estado de los productos del carrito.

export const orderFormMessageSchema = z.object({
    code: z.string(),
    message: z.string(),
    skuId: z.uuid().optional(),
});

// Representa el carrito completo que recibe el frontend.
// Los totales se calculan en el backend.

export const orderFormSchema = z.object({
    orderFormId: z.uuid(),

    items: z.array(orderFormItemSchema),

    value: z.number().int().nonnegative(),
    totalQuantity: z.number().int().nonnegative(),

    currency: z.literal("COP"),

    messages: z.array(orderFormMessageSchema),

    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
});

export type OrderForm = z.infer<typeof orderFormSchema>;

export type OrderFormItem = z.infer<typeof orderFormItemSchema>;

export type OrderFormMessage = z.infer<typeof orderFormMessageSchema>;

export type UpdateOrderFormItem = z.infer<
    typeof updateOrderFormItemSchema
>;
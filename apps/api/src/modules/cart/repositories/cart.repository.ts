import { prisma } from "../../../infrastructure/database/prisma.js";

// Seleccionamos los datos comerciales del SKU
// necesarios para construir los ítems del carrito.

const skuSelect = {
    id: true,
    name: true,
    price: true,
    listPrice: true,
    stock: true,
    images: true,
    attributes: true,
    isActive: true,

    product: {
        select: {
            id: true,
            name: true,
            slug: true,
            isActive: true,
        },
    },
} as const;

// Recuperamos los ítems del carrito junto con
// la información actualizada del catálogo.

const orderFormInclude = {
    items: {
        include: {
            sku: {
                select: skuSelect,
            },
        },
        orderBy: {
            id: "asc",
        },
    },
} as const;

export const cartRepository = {

    // Crea un carrito vacío con un identificador único.

    create() {
        return prisma.orderForm.create({
            data: {},
            include: orderFormInclude,
        });
    },

    // Recupera un carrito mediante su identificador.

    findById(orderFormId: string) {
        return prisma.orderForm.findUnique({
            where: {
                id: orderFormId,
            },
            include: orderFormInclude,
        });
    },

    // Consulta el SKU para conocer su precio,
    // inventario y estado actual.

    findSkuById(skuId: string) {
        return prisma.sKU.findUnique({
            where: {
                id: skuId,
            },
            select: skuSelect,
        });
    },

    // Agrega, actualiza o elimina un SKU del carrito.
    // Utilizamos una transacción para actualizar
    // el carrito y sus ítems como una sola operación.

    async setItemQuantity(
        orderFormId: string,
        skuId: string,
        quantity: number,
    ) {
        return prisma.$transaction(async (tx) => {

            await tx.orderForm.update({
                where: {
                    id: orderFormId,
                },
                data: {
                    updatedAt: new Date(),
                },
            });

            if (quantity === 0) {
                await tx.orderFormItem.deleteMany({
                    where: {
                        orderFormId,
                        skuId,
                    },
                });
            } else {
                await tx.orderFormItem.upsert({
                    where: {
                        orderFormId_skuId: {
                            orderFormId,
                            skuId,
                        },
                    },
                    create: {
                        orderFormId,
                        skuId,
                        quantity,
                    },
                    update: {
                        quantity,
                    },
                });
            }

            return tx.orderForm.findUniqueOrThrow({
                where: {
                    id: orderFormId,
                },
                include: orderFormInclude,
            });
        });
    },
};

// Inferimos el tipo desde la consulta de Prisma
// para evitar duplicar su estructura manualmente.

export type OrderFormRecord = NonNullable<
    Awaited<ReturnType<typeof cartRepository.findById>>
>;
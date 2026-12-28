import type { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../../infrastructure/database/prisma.js";
import { PRODUCT_PAGE_SIZE } from "@cart-intent/shared";

// Campos necesarios para presentar las tarjetas de productos
// en el listado del catálogo.

const productSummarySelect = {
    id: true,
    name: true,
    slug: true,

    brand: {
        select: {
            id: true,
            name: true,
            slug: true,
        },
    },

    category: {
        select: {
            id: true,
            name: true,
            slug: true,
            parentId: true,
        },
    },

    skus: {
        where: {
            isActive: true,
        },
        orderBy: [
            { price: "asc" },
            { id: "asc" },
        ],
        select: {
            id: true,
            price: true,
            listPrice: true,
            stock: true,
            images: true,
        },
    },
} satisfies Prisma.ProductSelect;

// Campos mínimos necesarios para ordenar los productos.
//
// Reutilizamos las condiciones y el orden de los SKU del
// listado para mantener consistencia con el precio mostrado
// en las tarjetas.
//
// Evitamos recuperar imágenes e información innecesaria.

const productSortSelect = {
    id: true,
    name: true,

    skus: {
        ...productSummarySelect.skus,

        select: {
            id: true,
            price: true,
            stock: true,
        },
    },
} satisfies Prisma.ProductSelect;

// Campos necesarios para la página de detalle del producto.
// Reutilizamos la selección del listado y agregamos
// la información específica de la PDP.

const productDetailSelect = {
    ...productSummarySelect,

    description: true,
    reference: true,
    specifications: true,

    skus: {
        ...productSummarySelect.skus,
        select: {
            ...productSummarySelect.skus.select,
            name: true,
            ean: true,
            reference: true,
            attributes: true,
        },
    },
} satisfies Prisma.ProductSelect;

export type ProductSummaryRecord = Prisma.ProductGetPayload<{
    select: typeof productSummarySelect;
}>;

export type ProductSortRecord = Prisma.ProductGetPayload<{
    select: typeof productSortSelect;
}>;

export type ProductDetailRecord = Prisma.ProductGetPayload<{
    select: typeof productDetailSelect;
}>;

export const productRepository = {

    // Recupera los productos activos de forma paginada,
    // utilizando el tamaño de página definido en shared.

    async findAll(page: number) {
        const where = {
            isActive: true,
        };

        const [products, total] = await prisma.$transaction(
            [
                prisma.product.findMany({
                    where,
                    select: productSummarySelect,

                    skip: (page - 1) * PRODUCT_PAGE_SIZE,
                    take: PRODUCT_PAGE_SIZE,

                    orderBy: [
                        { name: "asc" },
                        { id: "asc" },
                    ],
                }),

                prisma.product.count({ where }),
            ],
            {
                isolationLevel: "RepeatableRead",
            },
        );

        return { products, total };
    },

    // Recupera toda la información necesaria para la PDP
    // mediante el identificador del producto.

    async findById(id: string): Promise<ProductDetailRecord | null> {
        return prisma.product.findFirst({
            where: {
                id,
                isActive: true,
            },
            select: productDetailSelect,
        });
    },

    // Recupera la información comercial de los productos
    // correspondientes a los identificadores recibidos.

    findByIds(ids: string[]) {
        return prisma.product.findMany({
            where: {
                id: { in: ids },
                isActive: true,
            },
            select: productSummarySelect,
        });
    },

    // Recupera únicamente los datos necesarios para ordenar
    // todos los productos que cumplen con los filtros.
    //
    // El ordenamiento se realizará en el servicio antes
    // de aplicar la paginación.

    findSortValues(ids: string[]): Promise<ProductSortRecord[]> {
        return prisma.product.findMany({
            where: {
                id: { in: ids },
                isActive: true,
            },
            select: productSortSelect,
        });
    },
};
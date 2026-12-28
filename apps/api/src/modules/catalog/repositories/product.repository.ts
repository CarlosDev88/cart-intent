import type { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../../infrastructure/database/prisma.js";
import { PRODUCT_PAGE_SIZE } from "@cart-intent/shared";

// campos que queremos recuperar de PostgreSQL para el listado.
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

// campos de la pagina de detalle de producto reusando los campos de la consula anterior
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

export type ProductDetailRecord = Prisma.ProductGetPayload<{
    select: typeof productDetailSelect;
}>;

export const productRepository = {
    // trae todos los productos activos de forma paginada de 20 en 20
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

    // busca un prodcuto por ID
    async findById(id: string): Promise<ProductDetailRecord | null> {
        return prisma.product.findFirst({
            where: {
                id,
                isActive: true,
            },
            select: productDetailSelect,
        });
    },

    findByIds(ids: string[]) {
        return prisma.product.findMany({
            where: {
                id: { in: ids },
                isActive: true,
            },
            select: productSummarySelect,
        });
    },
};
import { prisma } from
    "../../../infrastructure/database/prisma.js";

// Recuperamos únicamente los datos necesarios para aplicar
// filtros y calcular sus opciones.
//
// Si recibimos identificadores de productos, trabajamos sobre
// los resultados del buscador. Si no, utilizamos todo el catálogo.

export const filterRepository = {
    async findDefinitions() {
        return prisma.facetDefinition.findMany({
            where: {
                isFilterable: true,
            },
            orderBy: [
                { sortOrder: "asc" },
                { key: "asc" },
            ],
        });
    },

    async findCategories() {
        return prisma.category.findMany({
            where: {
                isActive: true,
            },
            select: {
                id: true,
                name: true,
                slug: true,
                parentId: true,
            },
            orderBy: [
                { name: "asc" },
                { id: "asc" },
            ],
        });
    },

    async findProducts(candidateIds?: string[]) {
        if (candidateIds?.length === 0) {
            return [];
        }

        return prisma.product.findMany({
            where: {
                isActive: true,
                category: {
                    isActive: true,
                },
                ...(candidateIds !== undefined
                    ? {
                        id: {
                            in: candidateIds,
                        },
                    }
                    : {}),
            },

            select: {
                id: true,
                categoryId: true,

                brand: {
                    select: {
                        name: true,
                        slug: true,
                    },
                },

                skus: {
                    where: {
                        isActive: true,
                        stock: {
                            gt: 0,
                        },
                    },
                    select: {
                        id: true,
                        price: true,
                        attributes: true,
                    },
                },
            },

            orderBy: [
                { name: "asc" },
                { id: "asc" },
            ],
        });
    },
};

export type FilterProductRecord = Awaited<
    ReturnType<typeof filterRepository.findProducts>
>[number];

export type FilterCategoryRecord = Awaited<
    ReturnType<typeof filterRepository.findCategories>
>[number];

export type FilterDefinitionRecord = Awaited<
    ReturnType<typeof filterRepository.findDefinitions>
>[number];
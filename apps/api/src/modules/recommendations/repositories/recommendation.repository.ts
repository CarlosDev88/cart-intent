import { prisma } from "../../../infrastructure/database/prisma.js";

export interface IntentSimilarity {
    intentId: string;
    similarity: number;
}

export const recommendationRepository = {

    // Recupera los productos activos que forman
    // parte del contexto de compra del usuario.

    async findContextProducts(productIds: string[]) {

        if (!productIds.length) {
            return [];
        }

        return prisma.product.findMany({
            where: {
                id: {
                    in: productIds,
                },
                isActive: true,
            },

            select: {
                id: true,
                name: true,
            },

            orderBy: {
                id: "asc",
            },
        });
    },

    // Recupera únicamente las intenciones activas
    // que coinciden con al menos un indicador fuerte.
    //
    // También obtiene sus indicadores secundarios
    // y los productos complementarios disponibles.

    async findMatchingIntents(productIds: string[]) {

        if (!productIds.length) {
            return [];
        }

        return prisma.shoppingIntent.findMany({
            where: {
                isActive: true,

                products: {
                    some: {
                        productId: {
                            in: productIds,
                        },
                        role: "ANCHOR",
                        weight: {
                            gte: 1,
                        },
                    },
                },
            },

            select: {
                id: true,
                key: true,
                name: true,
                description: true,

                products: {
                    where: {
                        OR: [
                            {
                                role: "ANCHOR",
                                productId: {
                                    in: productIds,
                                },
                            },
                            {
                                role: "COMPLEMENT",

                                product: {
                                    isActive: true,

                                    category: {
                                        isActive: true,
                                    },

                                    skus: {
                                        some: {
                                            isActive: true,
                                            stock: {
                                                gt: 0,
                                            },
                                        },
                                    },
                                },
                            },
                        ],
                    },

                    select: {
                        productId: true,
                        role: true,
                        weight: true,
                    },

                    orderBy: {
                        productId: "asc",
                    },
                },
            },

            orderBy: {
                key: "asc",
            },
        });
    },

    // Compara el vector del contexto de compra
    // con los embeddings de las intenciones.
    //
    // La similitud complementa las reglas explícitas,
    // pero no determina por sí sola qué recomendar.

    async findIntentSimilarities(
        vector: number[],
        modelId: string,
    ): Promise<IntentSimilarity[]> {

        const queryVector = JSON.stringify(vector);

        return prisma.$queryRaw<IntentSimilarity[]>`
            SELECT
                i.id AS "intentId",
                1 - (
                    e.embedding <=> ${queryVector}::vector
                ) AS similarity

            FROM shopping_intent_embeddings e

            JOIN shopping_intents i
                ON i.id = e.intent_id

            WHERE i.is_active = true
              AND e.model_id = ${modelId}

            ORDER BY similarity DESC, i.id
        `;
    },
};

// Inferimos los tipos desde las consultas de Prisma
// para reutilizarlos en el algoritmo de ranking.

export type ContextProduct = Awaited<
    ReturnType<
        typeof recommendationRepository.findContextProducts
    >
>[number];

export type MatchingIntent = Awaited<
    ReturnType<
        typeof recommendationRepository.findMatchingIntents
    >
>[number];
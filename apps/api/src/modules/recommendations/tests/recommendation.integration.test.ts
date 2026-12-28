import { randomUUID } from "node:crypto";

import {
    afterAll,
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import request from "supertest";

import {
    orderFormSchema,
    recommendationResponseSchema,
} from "@cart-intent/shared";

import { app } from "../../../app.js";

import { prisma } from "../../../infrastructure/database/prisma.js";

import { embeddingService } from "../../../infrastructure/embeddings/embedding.service.js";

import { recommendationRepository } from "../repositories/recommendation.repository.js";

const createdCartIds: string[] = [];

// Identificador exclusivo para los vectores de prueba.
// No modificamos los embeddings reales del catálogo.

const TEST_MODEL_ID = `test-recommendations-${randomUUID()}`;

// Buscamos productos disponibles relacionados con
// una intención real del catálogo.

async function findAnchor(intentKey: string) {
    return prisma.product.findFirstOrThrow({
        where: {
            isActive: true,
            skus: {
                some: {
                    isActive: true,
                    stock: { gt: 0 },
                },
            },
            intentProducts: {
                some: {
                    role: "ANCHOR",
                    weight: { gte: 1 },
                    intent: {
                        key: intentKey,
                        isActive: true,
                    },
                },
            },
        },
        select: {
            id: true,
            name: true,
            skus: {
                where: {
                    isActive: true,
                    stock: { gt: 0 },
                },
                select: { id: true },
                take: 1,
            },
        },
        orderBy: {
            id: "asc",
        },
    });
}

async function createCart() {
    const response = await request(app)
        .post("/api/cart");

    expect(response.status).toBe(201);

    const cart = orderFormSchema.parse(response.body);

    createdCartIds.push(cart.orderFormId);

    return cart;
}

async function addProduct(
    orderFormId: string,
    skuId: string,
) {
    const response = await request(app)
        .patch(`/api/cart/${orderFormId}/items/${skuId}`)
        .send({ quantity: 1 });

    expect(response.status).toBe(200);
}

describe("Recommendation PostgreSQL integration", () => {
    beforeEach(() => {
        // Comprobamos el flujo real con reglas sin necesidad
        // de descargar ni inicializar el modelo de embeddings.

        vi.spyOn(embeddingService, "encodeQuery")
            .mockRejectedValue(
                new Error("Model disabled for integration tests"),
            );
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    afterAll(async () => {
        // Eliminamos exclusivamente los datos creados por los tests.

        await prisma.orderForm.deleteMany({
            where: {
                id: {
                    in: createdCartIds,
                },
            },
        });

        await prisma.$executeRaw`
            DELETE FROM shopping_intent_embeddings
            WHERE model_id = ${TEST_MODEL_ID}
        `;

        await prisma.$disconnect();
    });

    describe("Shopping intent initialization", () => {
        it("initializes all fifty shopping intents", async () => {
            const total = await prisma.shoppingIntent.count();

            expect(total).toBe(50);
        });

        it("provides active intents with strong anchors and complements", async () => {
            const intents = await prisma.shoppingIntent.findMany({
                where: {
                    isActive: true,
                },
                select: {
                    key: true,
                    products: {
                        select: {
                            productId: true,
                            role: true,
                            weight: true,
                        },
                    },
                },
            });

            expect(intents.length).toBeGreaterThan(0);

            for (const intent of intents) {
                const anchors = intent.products.filter(
                    (product) =>
                        product.role === "ANCHOR" &&
                        product.weight >= 1,
                );

                const complements = intent.products.filter(
                    (product) => product.role === "COMPLEMENT",
                );

                expect(anchors.length).toBeGreaterThan(0);
                expect(complements.length).toBeGreaterThan(0);
            }
        });
    });

    describe("Real catalog recommendations", () => {
        it("returns complementary products from a real PDP", async () => {
            const product = await findAnchor("pasta-bolognese");

            const response = await request(app)
                .get("/api/recommendations")
                .query({
                    productId: product.id,
                });

            expect(response.status).toBe(200);

            const result = recommendationResponseSchema.parse(
                response.body,
            );

            expect(result.recommendationMode).toBe("rules");
            expect(result.recommendations.length)
                .toBeGreaterThan(0);

            expect(
                result.recommendations.map(
                    (item) => item.product.id,
                ),
            ).not.toContain(product.id);
        });

        it("generates recommendations from a persisted cart", async () => {
            const product = await findAnchor("pasta-bolognese");
            const sku = product.skus[0];

            if (!sku) {
                throw new Error("Test product has no available SKU");
            }

            const cart = await createCart();

            await addProduct(cart.orderFormId, sku.id);

            const response = await request(app)
                .get("/api/recommendations")
                .query({
                    orderFormId: cart.orderFormId,
                });

            expect(response.status).toBe(200);

            const result = recommendationResponseSchema.parse(
                response.body,
            );

            expect(result.recommendations.length)
                .toBeGreaterThan(0);

            expect(
                result.recommendations.map(
                    (item) => item.product.id,
                ),
            ).not.toContain(product.id);
        });

        it("combines a real cart with a PDP", async () => {
            const anchor = await findAnchor("pasta-bolognese");
            const sku = anchor.skus[0];

            if (!sku) {
                throw new Error("Missing available SKU");
            }

            const secondProduct =
                await prisma.product.findFirstOrThrow({
                    where: {
                        id: { not: anchor.id },
                        isActive: true,
                        intentProducts: {
                            some: {
                                role: "COMPLEMENT",
                                intent: {
                                    key: "pasta-bolognese",
                                },
                            },
                        },
                        skus: {
                            some: {
                                isActive: true,
                                stock: { gt: 0 },
                            },
                        },
                    },
                    select: { id: true },
                });

            const cart = await createCart();

            await addProduct(cart.orderFormId, sku.id);

            const response = await request(app)
                .get("/api/recommendations")
                .query({
                    orderFormId: cart.orderFormId,
                    productId: secondProduct.id,
                });

            expect(response.status).toBe(200);

            const result = recommendationResponseSchema.parse(
                response.body,
            );

            expect(result.recommendations.length)
                .toBeGreaterThan(0);

            const ids = result.recommendations.map(
                (item) => item.product.id,
            );

            expect(ids).not.toContain(anchor.id);
            expect(ids).not.toContain(secondProduct.id);
        });

        it("returns only available complementary products", async () => {
            const product = await findAnchor("pc-gaming");

            const response = await request(app)
                .get("/api/recommendations")
                .query({ productId: product.id });

            expect(response.status).toBe(200);

            const result = recommendationResponseSchema.parse(
                response.body,
            );

            expect(result.recommendations.length)
                .toBeGreaterThan(0);

            const ids = result.recommendations.map(
                (item) => item.product.id,
            );

            const availableProducts = await prisma.product.count({
                where: {
                    id: { in: ids },
                    isActive: true,
                    skus: {
                        some: {
                            isActive: true,
                            stock: { gt: 0 },
                        },
                    },
                },
            });

            expect(availableProducts).toBe(ids.length);
        });

        it("returns no duplicate product IDs and respects the limit", async () => {
            const product = await findAnchor("laundry");

            const response = await request(app)
                .get("/api/recommendations")
                .query({ productId: product.id });

            expect(response.status).toBe(200);

            const result = recommendationResponseSchema.parse(
                response.body,
            );

            const ids = result.recommendations.map(
                (item) => item.product.id,
            );

            expect(ids.length).toBeGreaterThan(0);
            expect(ids.length).toBeLessThanOrEqual(5);
            expect(new Set(ids).size).toBe(ids.length);
        });

        it("returns no recommendations for an empty cart", async () => {
            const cart = await createCart();

            const response = await request(app)
                .get("/api/recommendations")
                .query({
                    orderFormId: cart.orderFormId,
                });

            expect(response.status).toBe(200);

            expect(response.body).toEqual({
                recommendations: [],
                recommendationMode: "none",
            });

            expect(embeddingService.encodeQuery)
                .not.toHaveBeenCalled();
        });

        it("returns HTTP 404 for an unknown product", async () => {
            const response = await request(app)
                .get("/api/recommendations")
                .query({
                    productId: randomUUID(),
                });

            expect(response.status).toBe(404);
        });

        it("returns HTTP 404 for an unknown cart", async () => {
            const response = await request(app)
                .get("/api/recommendations")
                .query({
                    orderFormId: randomUUID(),
                });

            expect(response.status).toBe(404);
        });
    });

    describe("Recommendation regression", () => {
        it("does not confuse tuna-flavored cat food with human food", async () => {
            const product = await prisma.product.findFirstOrThrow({
                where: {
                    isActive: true,
                    name: {
                        contains: "Whiskas gato adulto sabor atún",
                        mode: "insensitive",
                    },
                },
                select: { id: true },
            });

            const intents =
                await recommendationRepository.findMatchingIntents([
                    product.id,
                ]);

            const keys = intents.map((intent) => intent.key);

            expect(keys).toContain("cat-care");
            expect(keys).not.toContain("tuna-salad");

            const response = await request(app)
                .get("/api/recommendations")
                .query({ productId: product.id });

            expect(response.status).toBe(200);

            const result = recommendationResponseSchema.parse(
                response.body,
            );

            expect(result.recommendations.length)
                .toBeGreaterThan(0);

            expect(
                result.recommendations.every(
                    (item) => item.intentKey === "cat-care",
                ),
            ).toBe(true);
        });

        it("does not invent recommendations for an unmatched product", async () => {
            const product = await prisma.product.findFirstOrThrow({
                where: {
                    isActive: true,
                    intentProducts: {
                        none: {
                            role: "ANCHOR",
                            weight: { gte: 1 },
                            intent: { isActive: true },
                        },
                    },
                },
                select: { id: true },
            });

            const response = await request(app)
                .get("/api/recommendations")
                .query({
                    productId: product.id,
                });

            expect(response.status).toBe(200);

            expect(response.body).toEqual({
                recommendations: [],
                recommendationMode: "none",
            });
        });
    });

    describe("pgvector intent similarity", () => {
        it("stores 384-dimensional vectors and orders intents by cosine similarity", async () => {
            const intents = await prisma.shoppingIntent.findMany({
                where: { isActive: true },
                select: { id: true },
                orderBy: { id: "asc" },
                take: 2,
            });

            const first = intents[0];
            const second = intents[1];

            if (!first || !second) {
                throw new Error("Two active intents are required");
            }

            // Dos vectores ortogonales permiten comprobar
            // matemáticamente el orden de similitud.

            const firstVector = Array<number>(384).fill(0);
            const secondVector = Array<number>(384).fill(0);

            firstVector[0] = 1;
            secondVector[1] = 1;

            await prisma.$executeRaw`
                INSERT INTO shopping_intent_embeddings (
                    intent_id,
                    model_id,
                    content_hash,
                    embedding,
                    updated_at
                )
                VALUES (
                    ${first.id}::uuid,
                    ${TEST_MODEL_ID},
                    ${"a".repeat(64)},
                    ${JSON.stringify(firstVector)}::vector,
                    NOW()
                ), (
                    ${second.id}::uuid,
                    ${TEST_MODEL_ID},
                    ${"b".repeat(64)},
                    ${JSON.stringify(secondVector)}::vector,
                    NOW()
                )
            `;

            const dimensions = await prisma.$queryRaw<
                { dimensions: number }[]
            >`
                SELECT vector_dims(embedding) AS dimensions
                FROM shopping_intent_embeddings
                WHERE model_id = ${TEST_MODEL_ID}
            `;

            expect(dimensions).toHaveLength(2);

            for (const row of dimensions) {
                expect(row.dimensions).toBe(384);
            }

            const result =
                await recommendationRepository.findIntentSimilarities(
                    firstVector,
                    TEST_MODEL_ID,
                );

            expect(result).toHaveLength(2);
            expect(result[0]?.intentId).toBe(first.id);
            expect(result[0]?.similarity).toBeCloseTo(1);

            expect(result[1]?.intentId).toBe(second.id);
            expect(result[1]?.similarity).toBeCloseTo(0);
        });

        it("isolates intent embeddings by model identifier", async () => {
            const vector = Array<number>(384).fill(0);

            vector[0] = 1;

            const result =
                await recommendationRepository.findIntentSimilarities(
                    vector,
                    `nonexistent-model-${randomUUID()}`,
                );

            expect(result).toEqual([]);
        });
    });
});
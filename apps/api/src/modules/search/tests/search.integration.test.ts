import {
    afterAll,
    afterEach,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import { randomUUID } from "node:crypto";
import request from "supertest";

import { searchResponseSchema } from "@cart-intent/shared";

import { app } from "../../../app.js";

import { prisma } from
    "../../../infrastructure/database/prisma.js";

import { embeddingService } from
    "../../../infrastructure/embeddings/embedding.service.js";

import { searchRepository } from
    "../repositories/search.repository.js";

import { getRelevantLexicalMatches } from
    "../services/search-ranking.service.js";

// Probamos la búsqueda contra PostgreSQL y pgvector reales.
// Utilizamos el catálogo existente y generamos vectores de prueba
// controlados para verificar la similitud y el ordenamiento.
//
// Los vectores de prueba utilizan un modelId independiente para
// no modificar los embeddings reales del catálogo.

const testModelId = `integration-test-${randomUUID()}`;

const firstVector = Array.from(
    { length: 384 },
    (_, index) => index === 0 ? 1 : 0,
);

const secondVector = Array.from(
    { length: 384 },
    (_, index) => index === 1 ? 1 : 0,
);

let productIds: string[] = [];

describe("Search PostgreSQL integration", () => {
    beforeAll(async () => {
        const products = await prisma.$queryRaw<
            { id: string }[]
        >`
            SELECT id
            FROM products
            WHERE is_active = true
            ORDER BY id
            LIMIT 2
        `;

        productIds = products.map((product) => product.id);

        if (productIds.length !== 2) {
            throw new Error(
                "Integration tests require a seeded catalog",
            );
        }

        for (const [index, product] of products.entries()) {
            const vector = index === 0
                ? firstVector
                : secondVector;

            await prisma.$executeRaw`
                INSERT INTO product_embeddings (
                    product_id,
                    model_id,
                    content_hash,
                    embedding,
                    updated_at
                )
                VALUES (
                    ${product.id}::uuid,
                    ${testModelId},
                    ${"0".repeat(64)},
                    ${JSON.stringify(vector)}::vector,
                    CURRENT_TIMESTAMP
                )
            `;
        }
    });

    afterAll(async () => {
        try {
            await prisma.$executeRaw`
                DELETE FROM product_embeddings
                WHERE model_id = ${testModelId}
            `;
        } finally {
            await prisma.$disconnect();
        }
    });

    describe("PostgreSQL Full Text Search", () => {
        it("returns relevant lentil products", async () => {
            const matches = getRelevantLexicalMatches(
                await searchRepository.findLexicalMatches(
                    "lentejas",
                ),
            );

            expect(matches.length).toBeGreaterThan(0);

            expect(
                matches.every(
                    (product) => /lenteja/i.test(product.name),
                ),
            ).toBe(true);
        });

        it("returns equivalent results for synonyms", async () => {
            const first =
                await searchRepository.findLexicalMatches(
                    "portátil",
                );

            const second =
                await searchRepository.findLexicalMatches(
                    "laptop",
                );

            expect(first.length).toBeGreaterThan(0);

            expect(
                first.map((product) => product.productId).sort(),
            ).toEqual(
                second.map((product) => product.productId).sort(),
            );
        });

        it("removes irrelevant lexical matches from laptop searches", async () => {
            const matches = getRelevantLexicalMatches(
                await searchRepository.findLexicalMatches(
                    "laptop negra",
                ),
            );

            expect(matches.length).toBeGreaterThan(0);

            expect(
                matches.some(
                    (product) =>
                        /cosmetiquera/i.test(product.name),
                ),
            ).toBe(false);
        });

        it("does not confuse red shoes with unrelated red products", async () => {
            const matches =
                await searchRepository.findLexicalMatches(
                    "tenis rojos",
                );

            expect(matches).toEqual([]);
        });
    });

    describe("pgvector semantic search", () => {
        it("stores vectors with 384 dimensions", async () => {
            const result = await prisma.$queryRaw<
                { dimensions: number }[]
            >`
                SELECT vector_dims(embedding) AS dimensions
                FROM product_embeddings
                WHERE model_id = ${testModelId}
            `;

            expect(result).toHaveLength(2);

            expect(
                result.every(
                    (row) => row.dimensions === 384,
                ),
            ).toBe(true);
        });

        it("orders products by cosine similarity", async () => {
            const matches =
                await searchRepository.findSemanticMatches(
                    firstVector,
                    testModelId,
                );

            expect(matches).toHaveLength(2);

            expect(matches[0]?.productId).toBe(productIds[0]);
            expect(matches[0]?.similarity).toBeCloseTo(1, 5);

            expect(matches[1]?.productId).toBe(productIds[1]);
            expect(matches[1]?.similarity).toBeCloseTo(0, 5);
        });

        it("isolates embeddings by model identifier", async () => {
            const matches =
                await searchRepository.findSemanticMatches(
                    firstVector,
                    `missing-model-${randomUUID()}`,
                );

            expect(matches).toEqual([]);
        });
    });

    describe("Search endpoint with real database", () => {
        beforeEach(() => {
            // Evitamos descargar o ejecutar el modelo real.
            // Las consultas a PostgreSQL siguen siendo reales.
            vi.spyOn(embeddingService, "encodeQuery")
                .mockRejectedValue(
                    new Error("Model disabled for integration test"),
                );

            vi.spyOn(console, "warn")
                .mockImplementation(() => { });
        });

        afterEach(() => {
            vi.restoreAllMocks();
        });

        it("returns paginated products without duplicates between pages", async () => {
            const first = await request(app)
                .get("/api/search")
                .query({ q: "leche", page: 1 });

            const second = await request(app)
                .get("/api/search")
                .query({ q: "leche", page: 2 });

            expect(first.status).toBe(200);
            expect(second.status).toBe(200);

            const pageOne = searchResponseSchema.parse(
                first.body,
            );

            const pageTwo = searchResponseSchema.parse(
                second.body,
            );

            expect(pageOne.products).toHaveLength(20);
            expect(pageTwo.products.length).toBeGreaterThan(0);

            expect(pageOne.total).toBeGreaterThan(20);
            expect(pageOne.total).toBe(pageTwo.total);

            expect(pageOne.page).toBe(1);
            expect(pageTwo.page).toBe(2);

            const firstIds = new Set(
                pageOne.products.map((product) => product.id),
            );

            expect(
                pageTwo.products.every(
                    (product) => !firstIds.has(product.id),
                ),
            ).toBe(true);
        });

        it("returns relaxed alternatives from the real catalog", async () => {
            const response = await request(app)
                .get("/api/search")
                .query({ q: "nevera fucsia" });

            expect(response.status).toBe(200);

            const result = searchResponseSchema.parse(
                response.body,
            );

            expect(result.products.length).toBeGreaterThan(0);
            expect(result.matchMode).toBe("relaxed");
            expect(result.searchMode).toBe("lexical");
        });

        it("returns an empty result for an unknown query", async () => {
            const response = await request(app)
                .get("/api/search")
                .query({ q: "qzxw987" });

            expect(response.status).toBe(200);

            const result = searchResponseSchema.parse(
                response.body,
            );

            expect(result.products).toEqual([]);
            expect(result.total).toBe(0);
            expect(result.matchMode).toBe("none");
        });
    });
});
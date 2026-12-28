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
    productListResponseSchema,
    searchResponseSchema,
} from "@cart-intent/shared";

import { app } from "../../../app.js";

import { prisma } from
    "../../../infrastructure/database/prisma.js";

import { embeddingService } from
    "../../../infrastructure/embeddings/embedding.service.js";

import { searchRepository } from
    "../../search/repositories/search.repository.js";

import {
    getRelevantLexicalMatches,
    rankSearchCandidates,
} from "../../search/services/search-ranking.service.js";

// Pruebas de integración de los filtros contra PostgreSQL.
// Comparamos los productos devueltos por la API con los
// registros reales de la base de datos.
//
// Verificamos la jerarquía de categorías, los atributos SKU,
// los precios, las cantidades y la paginación.

async function getCatalog(url: string) {
    const response = await request(app)
        .get(url)
        .expect(200);

    return productListResponseSchema.parse(
        response.body,
    );
}

async function getSearch(url: string) {
    const response = await request(app)
        .get(url)
        .expect(200);

    return searchResponseSchema.parse(
        response.body,
    );
}

describe("Filter PostgreSQL integration", () => {
    afterAll(async () => {
        await prisma.$disconnect();
    });

    it("has all six filter definitions initialized", async () => {
        const definitions =
            await prisma.facetDefinition.findMany({
                where: {
                    isFilterable: true,
                },
                orderBy: {
                    sortOrder: "asc",
                },
            });

        expect(
            definitions.map((item) => item.key),
        ).toEqual([
            "dept",
            "category",
            "brand",
            "price",
            "color",
            "sizeAttr",
        ]);
    });

    it("filters products through the category hierarchy", async () => {
        const department = "ropa-y-accesorios";

        const expected = await prisma.$queryRaw<
            { total: number }[]
        >`
            WITH RECURSIVE category_tree AS (
                SELECT id
                FROM categories
                WHERE slug = ${department}
                  AND is_active = true

                UNION ALL

                SELECT c.id
                FROM categories c
                JOIN category_tree t
                    ON c.parent_id = t.id
                WHERE c.is_active = true
            )
            SELECT COUNT(*)::int AS total
            FROM products p
            JOIN category_tree t
                ON p.category_id = t.id
            WHERE p.is_active = true
        `;

        const result = await getCatalog(
            `/api/products?dept=${department}`,
        );

        expect(result.total).toBeGreaterThan(0);
        expect(result.total).toBe(expected[0]?.total);
    });

    it("preserves filter options across different pages", async () => {
        const first = await getCatalog(
            "/api/products?dept=ropa-y-accesorios&page=1",
        );

        const second = await getCatalog(
            "/api/products?dept=ropa-y-accesorios&page=2",
        );

        expect(first.products).toHaveLength(20);
        expect(second.products).toHaveLength(20);

        expect(first.total).toBe(second.total);
        expect(first.filters).toEqual(second.filters);

        const firstIds = new Set(
            first.products.map((product) => product.id),
        );

        expect(
            second.products.every(
                (product) => !firstIds.has(product.id),
            ),
        ).toBe(true);
    });

    it("returns products and prices matching color and size in the same SKU", async () => {
        const color = "#000000";
        const size = "M";

        const expected = await prisma.$queryRaw<
            { id: string; price: number }[]
        >`
            SELECT
                p.id,
                MIN(s.price)::int AS price
            FROM products p
            JOIN categories c ON c.id = p.category_id
            JOIN skus s ON s.product_id = p.id
            WHERE p.is_active = true
              AND c.is_active = true
              AND s.is_active = true
              AND s.stock > 0
              AND jsonb_exists(
                  s.attributes -> 'color',
                  ${color}
              )
              AND jsonb_exists(
                  s.attributes -> 'size',
                  ${size}
              )
            GROUP BY p.id
        `;

        const result = await getCatalog(
            "/api/products?color=%23000000&sizeAttr=M",
        );

        expect(expected.length).toBeGreaterThan(0);
        expect(result.total).toBe(expected.length);

        const expectedPrices = new Map(
            expected.map((product) => [
                product.id,
                product.price,
            ]),
        );

        for (const product of result.products) {
            expect(expectedPrices.has(product.id))
                .toBe(true);

            expect(product.price)
                .toBe(expectedPrices.get(product.id));
        }
    });

    it("supports multiple colors without counting products twice", async () => {
        const expected = await prisma.$queryRaw<
            { total: number }[]
        >`
            SELECT COUNT(DISTINCT p.id)::int AS total
            FROM products p
            JOIN categories c ON c.id = p.category_id
            JOIN skus s ON s.product_id = p.id
            WHERE p.is_active = true
              AND c.is_active = true
              AND s.is_active = true
              AND s.stock > 0
              AND (
                  jsonb_exists(
                      s.attributes -> 'color',
                      ${"#000000"}
                  )
                  OR
                  jsonb_exists(
                      s.attributes -> 'color',
                      ${"#FFFFFF"}
                  )
              )
        `;

        const result = await getCatalog(
            "/api/products?color=%23000000&color=%23FFFFFF",
        );

        expect(result.total).toBeGreaterThan(0);
        expect(result.total).toBe(expected[0]?.total);

        expect(
            new Set(
                result.products.map((product) => product.id),
            ).size,
        ).toBe(result.products.length);
    });

    it("counts unique products for a color option", async () => {
        const expected = await prisma.$queryRaw<
            { total: number }[]
        >`
            SELECT COUNT(DISTINCT p.id)::int AS total
            FROM products p
            JOIN categories c ON c.id = p.category_id
            JOIN skus s ON s.product_id = p.id
            WHERE p.is_active = true
              AND c.is_active = true
              AND s.is_active = true
              AND s.stock > 0
              AND jsonb_exists(
                  s.attributes -> 'color',
                  ${"#000000"}
              )
        `;

        const result = await getCatalog(
            "/api/products",
        );

        const colorFilter = result.filters.find(
            (filter) => filter.key === "color",
        );

        if (colorFilter?.type !== "checkbox") {
            throw new Error("Color filter not found");
        }

        const black = colorFilter.values.find(
            (option) => option.value === "#000000",
        );

        expect(black?.quantity)
            .toBe(expected[0]?.total);

        expect(black?.quantity)
            .toBeGreaterThan(0);
    });

    it("returns prices within the selected range", async () => {
        const min = 20000;
        const max = 80000;

        const expected = await prisma.product.count({
            where: {
                isActive: true,
                category: {
                    isActive: true,
                },
                skus: {
                    some: {
                        isActive: true,
                        stock: { gt: 0 },
                        price: {
                            gte: min,
                            lte: max,
                        },
                    },
                },
            },
        });

        const fullCatalog = await getCatalog(
            "/api/products",
        );

        const result = await getCatalog(
            `/api/products?min=${min}&max=${max}`,
        );

        expect(result.total).toBeGreaterThan(0);
        expect(result.total).toBe(expected);

        for (const product of result.products) {
            expect(product.price).not.toBeNull();
            expect(product.price).toBeGreaterThanOrEqual(min);
            expect(product.price).toBeLessThanOrEqual(max);
        }

        // El filtro de precio conserva su rango disponible
        // aunque el usuario haya seleccionado un intervalo.

        expect(
            result.filters.find(
                (filter) => filter.key === "price",
            ),
        ).toEqual(
            fullCatalog.filters.find(
                (filter) => filter.key === "price",
            ),
        );
    });

    it("returns empty results while preserving the selected filter", async () => {
        const result = await getCatalog(
            "/api/products?brand=marca-inexistente-xyz",
        );

        expect(result.total).toBe(0);
        expect(result.totalPages).toBe(0);
        expect(result.products).toEqual([]);

        const brandFilter = result.filters.find(
            (filter) => filter.key === "brand",
        );

        if (brandFilter?.type !== "checkbox") {
            throw new Error("Brand filter not found");
        }

        expect(brandFilter.values).toContainEqual({
            value: "marca-inexistente-xyz",
            label: "marca-inexistente-xyz",
            quantity: 0,
            selected: true,
        });
    });

    describe("Search with real catalog filters", () => {
        beforeEach(() => {
            // Simulamos únicamente la indisponibilidad del modelo
            // para realizar pruebas reproducibles en GitHub CI.
            // Las consultas y los filtros son reales.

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

        it("applies filters before paginating search candidates", async () => {
            const query = "leche";
            const min = 20000;
            const max = 80000;

            const lexicalMatches =
                getRelevantLexicalMatches(
                    await searchRepository
                        .findLexicalMatches(query),
                );

            const ranked = rankSearchCandidates(
                lexicalMatches,
                [],
            );

            const candidateIds = ranked.map(
                (item) => item.productId,
            );

            const expected = await prisma.product.findMany({
                where: {
                    id: { in: candidateIds },
                    isActive: true,
                    category: {
                        isActive: true,
                    },
                    skus: {
                        some: {
                            isActive: true,
                            stock: { gt: 0 },
                            price: {
                                gte: min,
                                lte: max,
                            },
                        },
                    },
                },
                select: {
                    id: true,
                },
            });

            const expectedIds = new Set(
                expected.map((product) => product.id),
            );

            const orderedIds = candidateIds.filter(
                (id) => expectedIds.has(id),
            );

            const result = await getSearch(
                `/api/search?q=${query}&min=${min}&max=${max}`,
            );

            expect(expected.length).toBeGreaterThan(0);
            expect(result.total).toBe(expected.length);
            expect(result.searchMode).toBe("lexical");

            expect(
                result.products.map(
                    (product) => product.id,
                ),
            ).toEqual(
                orderedIds.slice(0, 20),
            );
        });

        it("does not remove explicit filters when no products match", async () => {
            const result = await getSearch(
                "/api/search?q=leche" +
                "&brand=marca-inexistente-xyz",
            );

            expect(result.products).toEqual([]);
            expect(result.total).toBe(0);
            expect(result.totalPages).toBe(0);

            // La búsqueda encontró candidatos relevantes,
            // pero los filtros eliminaron sus resultados.

            expect(result.matchMode).toBe("strict");
        });
    });
});
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import type { FilterResponse } from "@cart-intent/shared";

import { filterService } from "../services/filter.service.js";

import {
    filterRepository,
    type FilterProductRecord,
    type FilterCategoryRecord,
    type FilterDefinitionRecord,
} from "../repositories/filter.repository.js";

// Verificamos las reglas de negocio de los filtros utilizando
// un catálogo simulado, sin consultar PostgreSQL.
//
// Comprobamos la selección múltiple, la jerarquía de categorías,
// los atributos del mismo SKU, las cantidades de productos
// únicos y las opciones disponibles de cada filtro.

const categories: FilterCategoryRecord[] = [
    {
        id: "dept-ropa",
        name: "Ropa",
        slug: "ropa",
        parentId: null,
    },
    {
        id: "cat-camisetas",
        name: "Camisetas",
        slug: "camisetas",
        parentId: "dept-ropa",
    },
    {
        id: "cat-deportivas",
        name: "Deportivas",
        slug: "deportivas",
        parentId: "cat-camisetas",
    },
    {
        id: "dept-mercado",
        name: "Mercado",
        slug: "mercado",
        parentId: null,
    },
    {
        id: "cat-despensa",
        name: "Despensa",
        slug: "despensa",
        parentId: "dept-mercado",
    },
];

const definitions: FilterDefinitionRecord[] = [
    {
        id: "1",
        key: "dept",
        label: "Departamento",
        type: "CATEGORY",
        scope: "PRODUCT",
        sortOrder: 10,
        isFilterable: true,
    },
    {
        id: "2",
        key: "category",
        label: "Categoría",
        type: "CATEGORY",
        scope: "PRODUCT",
        sortOrder: 20,
        isFilterable: true,
    },
    {
        id: "3",
        key: "brand",
        label: "Marca",
        type: "CHECKBOX",
        scope: "PRODUCT",
        sortOrder: 30,
        isFilterable: true,
    },
    {
        id: "4",
        key: "price",
        label: "Precio",
        type: "RANGE",
        scope: "SKU",
        sortOrder: 40,
        isFilterable: true,
    },
    {
        id: "5",
        key: "color",
        label: "Color",
        type: "CHECKBOX",
        scope: "SKU",
        sortOrder: 50,
        isFilterable: true,
    },
    {
        id: "6",
        key: "sizeAttr",
        label: "Talla",
        type: "CHECKBOX",
        scope: "SKU",
        sortOrder: 60,
        isFilterable: true,
    },
];

const products: FilterProductRecord[] = [
    {
        id: "p1",
        categoryId: "cat-deportivas",
        brand: {
            name: "Marca A",
            slug: "marca-a",
        },
        skus: [
            {
                id: "sku-1",
                price: 20000,
                attributes: {
                    color: ["#FF0000"],
                    size: ["S"],
                },
            },
            {
                id: "sku-2",
                price: 22000,
                attributes: {
                    color: ["#FF0000"],
                    size: ["S"],
                },
            },
            {
                id: "sku-3",
                price: 40000,
                attributes: {
                    color: ["#000000"],
                    size: ["M"],
                },
            },
        ],
    },
    {
        id: "p2",
        categoryId: "cat-camisetas",
        brand: {
            name: "Marca B",
            slug: "marca-b",
        },
        skus: [
            {
                id: "sku-4",
                price: 30000,
                attributes: {
                    color: ["#FF0000"],
                    size: ["M"],
                },
            },
            {
                id: "sku-5",
                price: 45000,
                attributes: {
                    color: ["#FFFFFF"],
                    size: ["L"],
                },
            },
        ],
    },
    {
        id: "p3",
        categoryId: "cat-despensa",
        brand: {
            name: "Marca A",
            slug: "marca-a",
        },
        skus: [
            {
                id: "sku-6",
                price: 5000,
                attributes: {},
            },
        ],
    },
    {
        id: "p4",
        categoryId: "cat-camisetas",
        brand: {
            name: "Marca B",
            slug: "marca-b",
        },
        skus: [],
    },
];

// Función auxiliar para recuperar las opciones de filtros
// de selección múltiple.

function getCheckboxOptions(
    filters: FilterResponse,
    key: "brand" | "color" | "sizeAttr",
) {
    const filter = filters.find(
        (item) => item.key === key,
    );

    if (filter?.type !== "checkbox") {
        throw new Error(`Filter ${key} not found`);
    }

    return filter.values;
}

describe("Filter service", () => {
    beforeEach(() => {
        vi.spyOn(filterRepository, "findCategories")
            .mockResolvedValue(categories);

        vi.spyOn(filterRepository, "findDefinitions")
            .mockResolvedValue(definitions);

        vi.spyOn(filterRepository, "findProducts")
            .mockImplementation(async (ids) =>
                ids === undefined
                    ? products
                    : products.filter(
                        (product) => ids.includes(product.id),
                    ),
            );
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe("Product filtering", () => {
        it("returns all products when no filters are applied", async () => {
            const result = await filterService.resolve({});

            expect(result.total).toBe(4);

            expect(result.productIds)
                .toEqual(["p1", "p2", "p3", "p4"]);
        });

        it("filters products by department hierarchy", async () => {
            const result = await filterService.resolve({
                dept: "ropa",
            });

            expect(result.productIds)
                .toEqual(["p1", "p2", "p4"]);
        });

        it("includes products from descendant categories", async () => {
            const result = await filterService.resolve({
                category: ["camisetas"],
            });

            expect(result.productIds)
                .toEqual(["p1", "p2", "p4"]);
        });

        it("filters products by brand", async () => {
            const result = await filterService.resolve({
                brand: ["marca-a"],
            });

            expect(result.productIds)
                .toEqual(["p1", "p3"]);
        });

        it("uses OR between values of the same filter", async () => {
            const result = await filterService.resolve({
                color: ["#000000", "#FFFFFF"],
            });

            expect(result.productIds)
                .toEqual(["p1", "p2"]);
        });

        it("uses AND between different filters", async () => {
            const result = await filterService.resolve({
                brand: ["marca-a"],
                color: ["#FF0000"],
            });

            expect(result.productIds)
                .toEqual(["p1"]);
        });
    });

    describe("SKU filtering", () => {
        it("requires color and size to match the same SKU", async () => {
            const result = await filterService.resolve({
                color: ["#FF0000"],
                sizeAttr: ["M"],
            });

            expect(result.productIds)
                .toEqual(["p2"]);

            expect(result.matchedSkuIds.get("p2"))
                .toEqual(["sku-4"]);
        });

        it("requires price and color to match the same SKU", async () => {
            const result = await filterService.resolve({
                color: ["#FF0000"],
                min: 35000,
            });

            expect(result.productIds).toEqual([]);
            expect(result.total).toBe(0);
        });

        it("includes both price range boundaries", async () => {
            const result = await filterService.resolve({
                min: 20000,
                max: 30000,
            });

            expect(result.productIds)
                .toEqual(["p1", "p2"]);

            expect(result.matchedSkuIds.get("p1"))
                .toEqual(["sku-1", "sku-2"]);

            expect(result.matchedSkuIds.get("p2"))
                .toEqual(["sku-4"]);
        });

        it("excludes products without available SKUs when filtering by price", async () => {
            const result = await filterService.resolve({
                min: 0,
            });

            expect(result.productIds)
                .not.toContain("p4");
        });
    });

    describe("Dynamic filter options", () => {
        it("counts each product only once per filter value", async () => {
            const result = await filterService.resolve({});

            const colors = getCheckboxOptions(
                result.filters,
                "color",
            );

            const red = colors.find(
                (color) => color.value === "#FF0000",
            );

            expect(red?.quantity).toBe(2);
        });

        it("preserves alternative colors compatible with the selected size", async () => {
            const result = await filterService.resolve({
                color: ["#FF0000"],
                sizeAttr: ["M"],
            });

            const colors = getCheckboxOptions(
                result.filters,
                "color",
            );

            expect(colors).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        value: "#FF0000",
                        quantity: 1,
                        selected: true,
                    }),
                    expect.objectContaining({
                        value: "#000000",
                        quantity: 1,
                        selected: false,
                    }),
                ]),
            );

            expect(colors).toHaveLength(2);
        });

        it("preserves selected values with zero results", async () => {
            const result = await filterService.resolve({
                brand: ["inexistente"],
            });

            expect(result.total).toBe(0);

            const brands = getCheckboxOptions(
                result.filters,
                "brand",
            );

            expect(brands).toContainEqual({
                value: "inexistente",
                label: "inexistente",
                quantity: 0,
                selected: true,
            });
        });

        it("calculates price range without applying its own selection", async () => {
            const result = await filterService.resolve({
                color: ["#FF0000"],
                min: 20000,
                max: 25000,
            });

            const price = result.filters.find(
                (filter) => filter.key === "price",
            );

            expect(result.productIds)
                .toEqual(["p1"]);

            expect(price).toMatchObject({
                type: "range",
                range: {
                    min: 20000,
                    max: 30000,
                },
            });
        });

        it("hides color and size filters for products without those attributes", async () => {
            const result = await filterService.resolve({
                dept: "mercado",
            });

            const keys = result.filters.map(
                (filter) => filter.key,
            );

            expect(keys).not.toContain("color");
            expect(keys).not.toContain("sizeAttr");
        });
    });

    describe("Search candidate filtering", () => {
        it("preserves search relevance order without duplicates", async () => {
            const result = await filterService.resolve(
                {},
                ["p2", "p1", "p2"],
            );

            expect(result.productIds)
                .toEqual(["p2", "p1"]);

            expect(result.total).toBe(2);
        });

        it("does not return the entire catalog for an empty search result", async () => {
            const result = await filterService.resolve(
                {},
                [],
            );

            expect(result.productIds).toEqual([]);
            expect(result.total).toBe(0);
            expect(result.filters).toEqual([]);
        });
    });
});
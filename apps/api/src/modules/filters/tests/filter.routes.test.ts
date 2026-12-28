import {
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
    type ProductListResponse,
    type SearchResponse,
} from "@cart-intent/shared";

import { app } from "../../../app.js";

import { productService } from
    "../../catalog/services/product.service.js";

import { searchService } from
    "../../search/services/search.service.js";

// Verificamos que los endpoints de catálogo y búsqueda
// reciban los filtros desde los parámetros de la URL.
//
// Utilizamos Supertest y servicios simulados para comprobar
// la validación, la selección múltiple y el contrato de respuesta
// sin depender de PostgreSQL ni del modelo de embeddings.

const catalogResponse: ProductListResponse = {
    products: [],
    total: 0,
    page: 1,
    pageSize: 20,
    totalPages: 0,
    filters: [
        {
            key: "color",
            label: "Color",
            type: "checkbox",
            values: [
                {
                    value: "#FF0000",
                    label: "Rojo",
                    quantity: 0,
                    selected: true,
                },
            ],
        },
    ],
};

const searchResponse: SearchResponse = {
    ...catalogResponse,
    searchMode: "lexical",
    matchMode: "none",
};

describe("Filter API", () => {
    beforeEach(() => {
        vi.spyOn(productService, "getProducts")
            .mockResolvedValue(catalogResponse);

        vi.spyOn(searchService, "search")
            .mockResolvedValue(searchResponse);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe("GET /api/products with filters", () => {
        it("receives filters and pagination from the URL", async () => {
            const response = await request(app)
                .get(
                    "/api/products?dept=ropa" +
                    "&category=camisetas" +
                    "&brand=marca-a" +
                    "&color=%23FF0000" +
                    "&sizeAttr=M" +
                    "&min=20000&max=80000&page=2",
                )
                .expect(200);

            expect(productService.getProducts)
                .toHaveBeenCalledWith(2, {
                    dept: "ropa",
                    category: ["camisetas"],
                    brand: ["marca-a"],
                    color: ["#FF0000"],
                    sizeAttr: ["M"],
                    min: 20000,
                    max: 80000,
                }, "default");

            expect(
                productListResponseSchema.safeParse(
                    response.body,
                ).success,
            ).toBe(true);
        });

        it("supports multiple values of the same filter", async () => {
            await request(app)
                .get(
                    "/api/products?color=%23000000" +
                    "&color=%23FFFFFF" +
                    "&sizeAttr=M&sizeAttr=L",
                )
                .expect(200);

            expect(productService.getProducts)
                .toHaveBeenCalledWith(1, {
                    color: ["#000000", "#FFFFFF"],
                    sizeAttr: ["M", "L"],
                }, "default");
        });

        it("removes duplicate filter values", async () => {
            await request(app)
                .get(
                    "/api/products?brand=marca-a" +
                    "&brand=marca-a",
                )
                .expect(200);

            expect(productService.getProducts)
                .toHaveBeenCalledWith(1, {
                    brand: ["marca-a"],
                }, "default");
        });

        it("returns the available filter options", async () => {
            const response = await request(app)
                .get("/api/products?color=%23FF0000")
                .expect(200);

            const data = productListResponseSchema.parse(
                response.body,
            );

            expect(data.filters)
                .toEqual(catalogResponse.filters);
        });
    });

    describe("GET /api/search with filters", () => {
        it("combines the search query with filters and pagination", async () => {
            const response = await request(app)
                .get(
                    "/api/search?q=camiseta" +
                    "&color=%23FF0000" +
                    "&sizeAttr=M&min=20000&page=3",
                )
                .expect(200);

            expect(searchService.search)
                .toHaveBeenCalledWith({
                    q: "camiseta",
                    color: ["#FF0000"],
                    sizeAttr: ["M"],
                    min: 20000,
                    page: 3,
                });

            expect(
                searchResponseSchema.safeParse(
                    response.body,
                ).success,
            ).toBe(true);
        });

        it("returns filter options alongside search metadata", async () => {
            const response = await request(app)
                .get("/api/search?q=camiseta&color=%23FF0000")
                .expect(200);

            const data = searchResponseSchema.parse(
                response.body,
            );

            expect(data.filters)
                .toEqual(searchResponse.filters);

            expect(data.searchMode).toBe("lexical");
            expect(data.matchMode).toBe("none");
        });
    });

    // Ambos endpoints deben rechazar los mismos filtros
    // inválidos porque utilizan el mismo esquema compartido.

    describe.each([
        "/api/products?",
        "/api/search?q=camiseta&",
    ])("Shared filter validation: %s", (endpoint) => {
        it.each([
            "min=-1",
            "max=1.5",
            "min=abc",
            "min=20000&max=10000",
            "max=2147483648",
            "color=",
            "dept=ropa&dept=mercado",
            "min=10000&min=20000",
        ])(
            "rejects invalid filters: %s",
            async (query) => {
                await request(app)
                    .get(`${endpoint}${query}`)
                    .expect(400);

                expect(productService.getProducts)
                    .not.toHaveBeenCalled();

                expect(searchService.search)
                    .not.toHaveBeenCalled();
            },
        );
    });
});
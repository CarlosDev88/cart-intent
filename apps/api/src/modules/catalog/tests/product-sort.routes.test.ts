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
} from "@cart-intent/shared";

import { app } from "../../../app.js";

import { productService } from "../services/product.service.js";

import {
    productRepository,
    type ProductSummaryRecord,
} from "../repositories/product.repository.js";

import { filterService } from
    "../../filters/services/filter.service.js";

function createSku(index: number, price: number) {
    return {
        id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
        price,
        listPrice: price,
        stock: 10,
        images: [],
    };
}

function createProduct(
    index: number,
    price: number,
): ProductSummaryRecord {
    return {
        id: `00000000-0000-4000-8000-${String(1000 + index).padStart(12, "0")}`,
        name: `Producto ${String(index).padStart(2, "0")}`,
        slug: `producto-${index}`,
        brand: null,

        category: {
            id: "00000000-0000-4000-8000-000000009999",
            name: "Test category",
            slug: "test-category",
            parentId: null,
        },

        skus: [
            createSku(2000 + index, price),
        ],
    };
}

// Generamos 45 productos para cubrir tres páginas.
//
// Los nombres están ordenados de forma ascendente,
// pero los precios están ordenados de forma descendente.
//
// Esto permite detectar si el servicio ordena únicamente
// los productos de una página en lugar del catálogo completo.

const products = Array.from(
    { length: 45 },
    (_, index) => createProduct(
        index + 1,
        (45 - index) * 1000,
    ),
);

function mockCatalog(
    candidates: ProductSummaryRecord[],
    matchedSkuIds = new Map(
        candidates.map((product) => [
            product.id,
            product.skus.map((sku) => sku.id),
        ]),
    ),
) {
    vi.mocked(filterService.resolve).mockResolvedValue({
        productIds: candidates.map((product) => product.id),
        total: candidates.length,
        filters: [],
        matchedSkuIds,
    });

    vi.mocked(productRepository.findSortValues)
        .mockResolvedValue(candidates);

    // El repositorio no garantiza el orden de los registros.
    // El servicio debe reconstruir el orden solicitado.

    vi.mocked(productRepository.findByIds)
        .mockResolvedValue([...candidates].reverse());
}

describe("Product sorting API", () => {

    beforeEach(() => {
        vi.spyOn(productService, "getProducts");
        vi.spyOn(filterService, "resolve");
        vi.spyOn(productRepository, "findSortValues");
        vi.spyOn(productRepository, "findByIds");

        mockCatalog(products);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it.each([
        "default",
        "price-asc",
        "price-desc",
        "name-asc",
        "name-desc",
    ] as const)(
        "accepts the sorting value %s",
        async (sort) => {
            const response = await request(app)
                .get(`/api/products?page=2&sort=${sort}`)
                .expect(200);

            const data = productListResponseSchema.parse(
                response.body,
            );

            expect(productService.getProducts)
                .toHaveBeenCalledWith(2, {}, sort);

            expect(data.page).toBe(2);
            expect(data.total).toBe(45);
            expect(data.totalPages).toBe(3);
            expect(data.products).toHaveLength(20);
        },
    );

    it("sorts the complete catalog before pagination by ascending price", async () => {

        const expected = [...products].reverse();

        const first = await request(app)
            .get("/api/products?page=1&sort=price-asc")
            .expect(200);

        const second = await request(app)
            .get("/api/products?page=2&sort=price-asc")
            .expect(200);

        const third = await request(app)
            .get("/api/products?page=3&sort=price-asc")
            .expect(200);

        const firstPage = productListResponseSchema.parse(
            first.body,
        );

        const secondPage = productListResponseSchema.parse(
            second.body,
        );

        const thirdPage = productListResponseSchema.parse(
            third.body,
        );

        expect(firstPage.products).toHaveLength(20);
        expect(secondPage.products).toHaveLength(20);
        expect(thirdPage.products).toHaveLength(5);

        const results = [
            ...firstPage.products,
            ...secondPage.products,
            ...thirdPage.products,
        ];

        expect(results.map((product) => product.id))
            .toEqual(expected.map((product) => product.id));

        expect(new Set(results.map((product) => product.id)).size)
            .toBe(45);

        expect(results.map((product) => product.price))
            .toEqual(
                Array.from(
                    { length: 45 },
                    (_, index) => (index + 1) * 1000,
                ),
            );

        expect(productRepository.findByIds)
            .toHaveBeenNthCalledWith(
                1,
                expected.slice(0, 20).map((product) => product.id),
            );

        expect(productRepository.findByIds)
            .toHaveBeenNthCalledWith(
                2,
                expected.slice(20, 40).map((product) => product.id),
            );

        expect(productRepository.findByIds)
            .toHaveBeenNthCalledWith(
                3,
                expected.slice(40).map((product) => product.id),
            );
    });

    it("preserves descending price order across pages", async () => {

        const first = await request(app)
            .get("/api/products?page=1&sort=price-desc")
            .expect(200);

        const second = await request(app)
            .get("/api/products?page=2&sort=price-desc")
            .expect(200);

        const firstPage = productListResponseSchema.parse(
            first.body,
        );

        const secondPage = productListResponseSchema.parse(
            second.body,
        );

        expect(
            firstPage.products.map((product) => product.price),
        ).toEqual(
            Array.from(
                { length: 20 },
                (_, index) => (45 - index) * 1000,
            ),
        );

        expect(
            secondPage.products.map((product) => product.price),
        ).toEqual(
            Array.from(
                { length: 20 },
                (_, index) => (25 - index) * 1000,
            ),
        );
    });

    it("uses the default ordering when sort is omitted", async () => {

        const response = await request(app)
            .get("/api/products")
            .expect(200);

        const data = productListResponseSchema.parse(
            response.body,
        );

        expect(productService.getProducts)
            .toHaveBeenCalledWith(1, {}, "default");

        expect(data.products.map((product) => product.id))
            .toEqual(
                products.slice(0, 20).map((product) => product.id),
            );

        expect(productRepository.findSortValues)
            .not.toHaveBeenCalled();
    });

    it("combines filters with sorting and preserves pagination metadata", async () => {

        const candidates = products.slice(0, 23);

        mockCatalog(candidates);

        const response = await request(app)
            .get("/api/products?brand=marca-a&page=2&sort=price-asc")
            .expect(200);

        const data = productListResponseSchema.parse(
            response.body,
        );

        expect(filterService.resolve)
            .toHaveBeenCalledWith({
                brand: ["marca-a"],
            });

        expect(productRepository.findSortValues)
            .toHaveBeenCalledWith(
                candidates.map((product) => product.id),
            );

        expect(data.total).toBe(23);
        expect(data.totalPages).toBe(2);
        expect(data.page).toBe(2);
        expect(data.products).toHaveLength(3);

        expect(data.products.map((product) => product.price))
            .toEqual([43000, 44000, 45000]);
    });

    it("sorts using the price of the SKU matching the filters", async () => {

        const cheapestSku = createSku(3001, 1000);
        const matchingSku = createSku(3002, 9000);

        const first = {
            ...createProduct(1, 1000),
            skus: [cheapestSku, matchingSku],
        };

        const second = createProduct(2, 5000);

        mockCatalog(
            [first, second],
            new Map([
                [first.id, [matchingSku.id]],
                [second.id, second.skus.map((sku) => sku.id)],
            ]),
        );

        const response = await request(app)
            .get("/api/products?color=%23FF0000&sort=price-asc")
            .expect(200);

        const data = productListResponseSchema.parse(
            response.body,
        );

        expect(data.products.map((product) => product.id))
            .toEqual([second.id, first.id]);

        expect(data.products.map((product) => product.price))
            .toEqual([5000, 9000]);
    });

    it.each([
        "sort=invalid",
        "sort=",
        "sort=price-asc&sort=price-desc",
    ])(
        "rejects invalid sorting parameters: %s",
        async (query) => {

            const response = await request(app)
                .get(`/api/products?${query}`)
                .expect(400);

            expect(response.body.error.code)
                .toBe("INVALID_SORT");

            expect(productService.getProducts)
                .not.toHaveBeenCalled();

            expect(productRepository.findSortValues)
                .not.toHaveBeenCalled();
        },
    );

    it("preserves invalid page validation", async () => {

        const response = await request(app)
            .get("/api/products?page=0&sort=price-asc")
            .expect(400);

        expect(response.body.error.code)
            .toBe("INVALID_PAGE");

        expect(productService.getProducts)
            .not.toHaveBeenCalled();
    });

    it("returns an empty sorted catalog without querying products", async () => {

        mockCatalog([]);

        const response = await request(app)
            .get("/api/products?sort=price-asc")
            .expect(200);

        const data = productListResponseSchema.parse(
            response.body,
        );

        expect(data.products).toEqual([]);
        expect(data.total).toBe(0);
        expect(data.totalPages).toBe(0);

        expect(productRepository.findSortValues)
            .not.toHaveBeenCalled();

        expect(productRepository.findByIds)
            .not.toHaveBeenCalled();
    });
});
